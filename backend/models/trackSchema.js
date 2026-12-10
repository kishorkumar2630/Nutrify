const mongoose=require('mongoose')

let trackSchema=mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users",
        required:[true,"userID is required"]
    },
    foodId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"foods",
        required:[true,"foodID is required"]
    },
    date:{
        type:String,

        default:()=>{let d=new Date();return d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();}
    },
    quantity:{
        type:Number,
        required:[true,"quantity is required"]
    }
},{timestamps:true})

let trackModel=mongoose.model("tracks",trackSchema)

module.exports=trackModel;