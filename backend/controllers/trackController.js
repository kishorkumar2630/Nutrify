const trackModel=require('../models/trackSchema')

const addFoodTrack=async(req,res)=>{
    let userData={
        userId:req.body.userId,
        foodId:req.body.foodId,
        quantity:req.body.quantity
    };
    if(req.body.date !== undefined){
        let dateParts=typeof req.body.date === 'string' && req.body.date.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if(dateParts){
            userData.date=Number(dateParts[1])+"/"+Number(dateParts[2])+"/"+dateParts[3];
        }
        else{
            let d=new Date(req.body.date);
            userData.date=d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();
        }
    }
    try{
        let data=await trackModel.create(userData);
        res.status(201).send({"message":"track added successfully"})
    }
    catch(err){
        res.status(500).send({"message":"server failed to load"})
        console.log(err)
    }
}
const myTrack=async(req,res)=>{
   let id=req.params.id;
   try{
     let data=await trackModel.find({userId:id})
     res.status(200).send(data)
   }
   catch(err){
    res.status(500).send({"message":"server failed to load"})
    console.log(err);
   }
}
const myTrackDate= async (req, res) => {
     let d = new Date( req.params.date);
     let stringDate=d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();
      
    let id = req.params.userId;
    try {
        let data = await trackModel.find({
            userId: id,
            date: stringDate
        });

        res.status(200).send(data);
    }
    catch (err) {
        res.status(500).send({
            message: "Server failed to load"
        });
        console.log(err);
    }
    
}

module.exports={addFoodTrack,myTrack,myTrackDate}