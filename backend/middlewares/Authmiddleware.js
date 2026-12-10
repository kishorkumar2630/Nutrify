const jwt=require('jsonwebtoken');

const middleware=(req,res,next)=>{
    let auth=req.headers.authorization
    if(!auth){
        res.status(401).send({"message":"unauthorized user"})
    }
    else{
        let token=auth.split(' ')[1]
        if(!token){
            res.send({"message":"unauthorized entry"})
        }
        else{
            jwt.verify(token,process.env.secret_key,(err,success)=>{
                if(success){
                    req.user=success;
                    console.log(success)
                    next()
                }
                else{
                    res.status(401).send({"message":"unauthorized/token invalid"})
                }
            })
        }
    }
}

const adminMiddleware=(req,res,next)=>{
    if(req.user.role!="admin"){
        res.status(401).send("only admin is allowed")
    }
    else{
        next()
    }
}

module.exports={middleware,adminMiddleware}