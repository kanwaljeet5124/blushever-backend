const {User} = require('./user.model');
const {Authors} = require('./author.model');
const {Staff} = require('./staff.model');
const {PermissionModules} = require('./permissions_modules.model');
const {StaffPermissions} = require('./admin_permisions.model');
const {Categories} = require('./categories.model');
const {Products} = require('./products.model');
const {Blogs} = require("./blogs.model");
const {Topics} = require('./topics.model');

module.exports = {
  Authors,
  User,
  Staff,
  PermissionModules,
  StaffPermissions,
  Categories,
  Products,
  Blogs,
  Topics
};