const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const httpStatus = require('http-status');
const catchAsync = require('../utils/catchAsync');
const {adminService} = require('../services');
const {JWT_SECRET} = require('../config/config');
const adminAuth = async (req, res, next) => {
    try{
        const token = req.header('Authorization')?.replace('Bearer', '').trim();
        if(!token){
            return res.status(401).send({
                status: false,
                message: "Access denied, token has not provided"
            })
        }
        const decoded = jwt.verify(token, JWT_SECRET);
        const member = await adminService.getUserById(decoded.id);
        if(!member){
            return res.status(404).send({
                status: false,
                message: "Invalid credentials."
            })
        }
        req.staff = member;
        next();
    }
    catch(e){
        if(e instanceof jwt.JsonWebTokenError){
            return res.status(httpStatus.UNAUTHORIZED).json({
                status: false,
                message: "Token Expired"
            })
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            status: false,
            message: "An error occurred while processing the token"
        })
    }
}

module.exports = {
    adminAuth
}