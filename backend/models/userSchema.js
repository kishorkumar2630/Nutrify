const mongoose=require('mongoose')

let userSchema=mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is mandatory"],
        minlength:[3,"atleast 3 characters required"]
    },
    age:{
        type:Number,
        required:[true,"age is required"],
        min:[16,"minimum age should be 16"]
    },
    email:{
        type:String,
        required:[true,"email is required"],
        unique:[true,"email should be unique"]
    },
    password:{
        type:String,
        required:[true,"password is required"],
        minlength:[8,"password should be 8 or more char long"]
    },
    height:{
        type:Number,
        required:[true,"height is required"],
        
    },
    weight:{
        type:Number,
        required:[true,"weight is required"]
    },
    role:{
        type:String,
        enum:["user","admin"],
        required:[true,"role is required"]
    }
},{timestamps:true})

let userModel=mongoose.model("users",userSchema)

module.exports=userModel