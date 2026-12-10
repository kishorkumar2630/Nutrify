const express=require('express')
const helmet=require('helmet')
const cors=require('cors')
//get route configs
const userRoutes=require('./routes/userRoutes')
const foodRoutes=require('./routes/foodRoutes')
const trackRoutes=require('./routes/trackRoutes')

//create server
const app=express()

//applying middleware and security
app.use(express.json());
app.use(helmet());
app.use(cors());

app.use("/api/users",userRoutes)
app.use("/api/tracks",trackRoutes)
app.use("/api/foods",foodRoutes)

module.exports=app;