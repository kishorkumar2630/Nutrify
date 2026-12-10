const express=require('express')
const router=express.Router()


const{Login,Register,getUsers}=require('../controllers/userControllers')
const rateLimit = require('../middlewares/rateLimiters')
const {middleware,adminMiddleware}=require('../middlewares/Authmiddleware')

router.post("/login",rateLimit,Login);

router.post("/register",rateLimit,Register)

router.get("/users",middleware,adminMiddleware,getUsers)

module.exports=router;