const mongoose = require('mongoose')

//mongoose-connect
const connectDb = async () => {
   try {
      let data = await mongoose.connect(process.env.MONGO_URL)
      console.log("connected to db atlas")
   }
   catch (err) {
      console.log(err, "failed to connect with mongodb")
   }
}

module.exports = connectDb;