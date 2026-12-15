'use strict';

const catalyst = require('zcatalyst-sdk-node');

function initialize(req) {
    return catalyst.initialize(req);
}

module.exports = {
    initialize
};