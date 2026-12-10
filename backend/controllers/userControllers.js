const bcrypt =require('bcrypt');
const jwt=require('jsonwebtoken');
const userModel=require('../models/userSchema')


const Register=(req,res)=>{
    let userCred=req.body;
    
            try{
                bcrypt.hash(userCred.password,10,async (err,hashedPassword)=>{
                if(!err){
                userCred.password=hashedPassword;
                userCred.role="user";
                let data= await userModel.create(userCred)
                res.send({"message":"user created successfully"})
                }
                else{
                console.log(err);
                }
                })
            }
            catch(err){
                console.log(err)
            }
        
        
}

const Login=async(req,res)=>{
    let userCred=req.body
    try{
        let data=await userModel.findOne({email:userCred.email})
        if(!data){
            res.send({"message":"user not found"})
        }
        else{
            bcrypt.compare(userCred.password,data.password,(err,success)=>{
                if(success){
                    jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
                       if(token){
                         res.send({"message":"login successfull","token":token})
                       }
                    })
                }
                else{
                    res.send("incorrect password");
                }
            })
        }
    }
    catch(err){
        console.log(err)
    }
}

const getUsers=async(req,res)=>{
    try{
        let data=await userModel.find()
        if(!data){
            return res.status(404).send("no data found")
        }
        return res.status(200).send(data)
    }
    catch(err){
        console.log(err)
        return res.status(500).send({message:"server failed to load"})
    }
}

module.exports={Login,Register,getUsers}