"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const { Readable } = require("node:stream");

let queryLog, role, assigned, invalidPermission, duplicate, admin;
const normalRole = { role_code:"sales", role_name:"Sales", description:"", is_system:false, is_active:true, version:"v1" };
const client = {
  async query(sql, params) {
    sql = sql.replace(/\s+/g, " ").trim();
    queryLog.push({sql,params});
    if (sql.startsWith("SELECT role_code")) return {rows:role?[role]:[],rowCount:role?1:0};
    if (sql.startsWith("INSERT INTO auth.roles")) {
      if (duplicate) throw Object.assign(new Error("duplicate"),{code:"23505"});
      return {rows:[{id:"20"}],rowCount:1};
    }
    if (sql.startsWith("SELECT id FROM auth.permissions")) return {rows:invalidPermission?[]:params[0].map((_,i)=>({id:i+1})),rowCount:invalidPermission?0:params[0].length};
    if (sql.startsWith("SELECT 1 FROM auth.user_roles")) return {rows:[],rowCount:assigned?1:0};
    return {rows:[],rowCount:0};
  },
  release(){queryLog.push({sql:"RELEASE"});}
};
const pool = {connect:async()=>client,query:async()=>({rows:[]})};
const backup = Module._load;
Module._load = function(request,parent,...rest) {
  if (request === "../config/postgres" && parent.filename.endsWith("accessService.js")) return pool;
  if (request === "../middleware/permissionMiddleware" && parent.filename.endsWith("accessController.js")) return {requireSuperAdmin:async()=>admin};
  if (request === "./sessionMiddleware" && parent.filename.endsWith("permissionMiddleware.js")) return {authenticateSession:async()=>admin};
  return backup.call(this,request,parent,...rest);
};
const service = require("../services/accessService");
const handler = require("../controllers/accessController");
const { hasPermission,requirePermission } = require("../middleware/permissionMiddleware");
Module._load=backup;
const good = () => ({ roleCode:"sales_demo", roleName:"Sales Demo", description:"", isActive:true, permissionCodes:["crm.view"],version:"v1" });
function reset(){queryLog=[];role={...normalRole};assigned=false;invalidPermission=false;duplicate=false;admin={success:true,user:{isSuperAdmin:true}};}
test.beforeEach(reset);
function status(code){return e=>e.statusCode===code;}
test("creates role and its mappings atomically",async()=>{
  assert.deepEqual(await service.createRole(good()),{id:"20"});
  assert.equal(queryLog[0].sql,"BEGIN");
  assert.equal(queryLog.at(-2).sql,"COMMIT");
  assert(queryLog.some(q=>q.sql.startsWith("INSERT INTO auth.role_permissions")));
});
test("rejects reserved super_admin code before opening transaction",async()=>{
  await assert.rejects(service.createRole({...good(),roleCode:"super_admin"}),status(400));assert.equal(queryLog.length,0);
});
test("rolls back if permissions invalid",async()=>{
  invalidPermission=true;
  await assert.rejects(service.createRole(good()),status(400));
  assert(queryLog.some(q=>q.sql==="ROLLBACK"));assert(!queryLog.some(q=>q.sql==="COMMIT"));
});
test("duplicate role code produces conflict and rollback",async()=>{
  duplicate=true;await assert.rejects(service.createRole(good()),status(409));
  assert(queryLog.some(q=>q.sql==="ROLLBACK"));
});
test("updates custom role",async()=>{
  await service.updateRole("2",good());
  assert(queryLog.some(q=>q.sql.startsWith("UPDATE auth.roles SET role_name")));
  assert.equal(queryLog.at(-2).sql,"COMMIT");
});
test("protects super admin",async()=>{
  role.role_code="super_admin";await assert.rejects(service.updateRole("2",good()),status(403));await assert.rejects(service.deleteRole("2","v1"),status(403));
});
test("system role metadata protected but grants may change",async()=>{
  role.is_system=true;
  await assert.rejects(service.updateRole("2",good()),status(403));
  await service.updateRole("2",{...good(),roleName:"Sales"});
  assert(queryLog.some(q=>q.sql==="UPDATE auth.roles SET updated_at=NOW() WHERE id=$1"));
  await assert.rejects(service.deleteRole("2","v1"),status(403));
});
test("rejects stale version",async()=>{
  await assert.rejects(service.updateRole("2",{...good(),version:"old"}),status(409));
  assert(!queryLog.some(q=>q.sql.startsWith("DELETE FROM auth.role_permissions")));
});
test("cannot delete assigned role",async()=>{
  assigned=true;await assert.rejects(service.deleteRole("2","v1"),status(409));
  assert(!queryLog.some(q=>q.sql.startsWith("DELETE FROM auth.roles")));
});
test("delete unused custom role",async()=>{
  await service.deleteRole("2","v1");
  assert(queryLog.some(q=>q.sql.startsWith("DELETE FROM auth.roles")));
  assert.equal(queryLog.at(-2).sql,"COMMIT");
});
async function call(method,path,data,origin="http://localhost:3001"){
  const req=Readable.from(data===undefined?[]:[JSON.stringify(data)]);
  req.method=method;req.headers={"content-type":"application/json",origin};
  let code,payload;
  const res={writeHead(c){code=c;},end(s){payload=JSON.parse(s);}};
  const matched=await handler(req,res,path);
  return {code,payload,matched};
}
test("API returns 401 without session and 403 without super admin",async()=>{
  for(const code of [401,403]){
    admin={success:false,statusCode:code,message:"Denied"};
    assert.equal((await call("GET","/admin/permissions")).code,code);
    assert.equal((await call("POST","/admin/access/roles",good())).code,code);
  }
  assert.equal(queryLog.length,0);
});
test("write requests reject foreign origins",async()=>{
  assert.equal((await call("POST","/admin/access/roles",good(),"https://example.invalid")).code,403);
  assert.equal(queryLog.length,0);
});
test("API returns 201 for valid create, 400 for invalid data",async()=>{
  const origin=(process.env.AUTH_ALLOWED_ORIGINS||"http://localhost:3001").split(",")[0].trim();
  assert.equal((await call("POST","/admin/access/roles",good(),origin)).code,201);
  assert.equal((await call("POST","/admin/access/roles",{},origin)).code,400);
});
test("routes do not intercept unrelated endpoints",async()=>{
  assert.equal((await call("GET","/admin/users")).matched,false);
});
test("permission middleware denies missing grant and allows explicit grant or super admin",async()=>{
  assert.equal(hasPermission({permissions:[]},"crm.view"),false);
  assert.equal(hasPermission({permissions:["crm.view"]},"crm.view"),true);
  assert.equal(hasPermission({isSuperAdmin:true},"crm.view"),true);
  admin={success:true,user:{permissions:[]}};
  assert.equal((await requirePermission({},"crm.view")).statusCode,403);
  admin={success:true,user:{permissions:["crm.view"]}};
  assert.equal((await requirePermission({},"crm.view")).success,true);
});
