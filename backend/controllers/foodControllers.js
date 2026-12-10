const foodModel=require('../models/foodSchema')

const Foods=async (req, res) => {
    try {
        let found = await foodModel.find();
        if (found) {
            res.send(found)
        }
        else {
            res.send("Data Not Found")
        }
    }
    catch(err) {
        res.status(500).send({ message: "Server failed to load" })
    }
}

const Search=async(req,res)=>{
    let userName= req.params.name;
    try{
        let datas= await foodModel.find({name:{
            $regex:userName,$options:'i'
        }})
        if(datas.length === 0){
            res.send("Not Found")
        }
        else{
            res.send(datas)
        }
    }
    catch(err){
        res.status(500).send("Server Failed")
        console.log(err)
    }
}

const AddNewFood=async(req,res)=>{
    let userData={
        name:req.body.name,
        category:req.body.category,
        image:req.body.image,
        servingSize:req.body.servingSize,
        servingUnit:req.body.servingUnit,
        calories:req.body.calories,
        protein:req.body.protein,
        carbs:req.body.carbs,
        fats:req.body.fats,
        fiber:req.body.fiber,
        sugar:req.body.sugar,
        saturatedFat:req.body.saturatedFat,
        cholesterol:req.body.cholesterol,
        sodium:req.body.sodium,
        potassium:req.body.potassium,
        vitaminC:req.body.vitaminC,
        calcium:req.body.calcium,
        iron:req.body.iron,
        foodType:req.body.foodType
    }
    try{
        let data=await foodModel.create(userData)
        if(data){
            res.status(201).send({message:"food created",data:data})
        }
        
    }
    catch(err){
        console.log(err)
        res.status(500).send({message:err.message})
    }
}

module.exports={Foods,Search,AddNewFood};