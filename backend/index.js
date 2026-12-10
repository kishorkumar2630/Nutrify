// const express=require('express');
// const mongoose=require('mongoose');
// const bcrypt =require('bcrypt');
// const jwt=require('jsonwebtoken');
// require('dotenv').config();
// const helmet=require('helmet')
// const limiter=require('express-rate-limit')
// const cors=require('cors')

// const userModel=require('./models/userSchema')
// const foodModel=require('./models/foodSchema')
// const trackModel=require('./models/trackSchema')

// //creating server
// const app=express()
// app.use(express.json())

// app.use(cors())
// //security
// app.use(helmet())

// //range
// const range=limiter.rateLimit({
//     windowMs:5*60*1000,
//     limit:5,
//     message:"please try again after 5 mins"
// })

// //apply limitto login
// app.use("/login",range)

// //middleware
// function middleware(req,res,next){
//     let auth=req.headers.authorization
//     if(!auth){
//         res.status(401).send({"message":"unauthorized user"})
//     }
//     else{
//         let token=auth.split(' ')[1]
//         if(!token){
//             res.send({"message":"unauthorized entry"})
//         }
//         else{
//             jwt.verify(token,process.env.secret_key,(err,success)=>{
//                 if(success){
//                     req.user=success;
//                     console.log(success)
//                     next()
//                 }
//                 else{
//                     res.status(401).send({"message":"unauthorized/token invalid"})
//                 }
//             })
//         }
//     }
// }

// //Auth middleware
// function AuthMiddleware(req,res,next){
//     if(req.user.role!="admin"){
//         res.status(401).send("only admin is allowed")
//     }
//     else{
//         next()
//     }
// }

// //Register End points

// app.post("/register",(req,res)=>{
//     let userCred=req.body;
    
//             try{
//                 bcrypt.hash(userCred.password,10,async (err,hashedPassword)=>{
//                 if(!err){
//                 userCred.password=hashedPassword;
//                 userCred.role="user";
//                 let data= await userModel.create(userCred)
//                 res.send({"message":"user created successfully"})
//                 }
//                 else{
//                 console.log(err);
//                 }
//                 })
//             }
//             catch(err){
//                 console.log(err)
//             }
        
        
// })

// //login
// app.post("/login",async(req,res)=>{
//     let userCred=req.body
//     try{
//         let data=await userModel.findOne({email:userCred.email})
//         if(!data){
//             res.send({"message":"user not found"})
//         }
//         else{
//             bcrypt.compare(userCred.password,data.password,(err,success)=>{
//                 if(success){
//                     jwt.sign({id:data._id,role:data.role,email:data.email},process.env.secret_key,(err,token)=>{
//                        if(token){
//                          res.send({"message":"login successfull","token":token})
//                        }
//                     })
//                 }
//                 else{
//                     res.send("incorrect password");
//                 }
//             })
//         }
//     }
//     catch(err){
//         console.log(err)
//     }
// })
// //add food 
// app.post('/addfood',middleware,AuthMiddleware,async(req,res)=>{
//     let userData=req.body
//     try{
//         let data=await foodModel.create(userData)
//         if(data){
//             res.status(201).send({message:"food created",data:data})
//         }
        
//     }
//     catch(err){
//         console.log(err)
//         res.status(500).send({message:err.message})
//     }
// })

// //get food
// app.get('/foods',middleware,async (req, res) => {
//     try {
//         let found = await foodModel.find();
//         if (found) {
//             res.send(found)
//         }
//         else {
//             res.send("Data Not Found")
//         }
//     }
//     catch(err) {
//         console.log(err)   
//     }
// })

// //get food by name 
// app.get("/foods/:name",middleware,async(req,res)=>{
//     let userName= req.params.name;
//     try{
//         let datas= await foodModel.find({name:{
//             $regex:userName,$options:'i'
//         }})
//         if(datas.length === 0){
//             res.send("Not Found")
//         }
//         else{
//             res.send(datas)
//         }
//     }
//     catch(err){
//         res.status(500).send("Server Failed")
//         console.log(err)
//     }
// })

// //user adding food data into track
// app.post("/addfoodtrack",middleware,async(req,res)=>{
//     let userData=req.body;
//     try{
//         let data=await trackModel.create(userData);
//         res.status(201).send({"message":"track added successfully"})
//     }
//     catch(err){
//         res.status(500).send({"message":"server failed to load"})
//         console.log(err)
//     }
// })

// // Track by date and user ID
// app.get("/myTrack/:date/:userId",middleware, async (req, res) => {
//      let d = new Date( req.params.date);
//      let stringDate=d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();
      
//     let id = req.params.userId;
//     try {
//         let data = await trackModel.find({
//             userId: id,
//             date: stringDate
//         });

//         res.status(200).send(data);
//     }
//     catch (err) {
//         res.status(500).send({
//             message: "Server failed to load"
//         });
//         console.log(err);
//     }
    
// });
// //find track by user id
// app.get("/myTrack/:id",middleware,async(req,res)=>{
//    let id=req.params.id;
//    try{
//      let data=await trackModel.find({userId:id})
//      res.status(200).send(data)
//    }
//    catch(err){
//     res.status(500).send({"message":"server failed to load"})
//     console.log(err);
//    }
// })

// //users endpoint
// app.get("/users",middleware,AuthMiddleware,async(req,res)=>{
//     try{
//         let data=await userModel.find()
//         if(!data){
//             res.status(404).send("no data found")
//         }
//         else{
//             res.status(200).send(data)
//         }
//     }
//     catch(err){
//         res.status(500).send({message:"server failed to load"})
//         console.log(err)
//     }
// })


// //mongoose-connect
// mongoose.connect(process.env.MONGO_URL)
// .then(()=>console.log("connected to database"))
// .catch((err)=>console.log(err))

// //asssign port
// app.listen(process.env.port,()=>{
//     console.log("Server running on port 3000")
// })