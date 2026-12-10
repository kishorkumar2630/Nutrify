const app=require('./App')

const connectDb=require('./config/db')

require('dotenv').config();

const startServer=()=>{
    connectDb();
    app.listen(process.env.port,()=>{
        console.log(`server is running${process.env.port}`)
    })


}

startServer();