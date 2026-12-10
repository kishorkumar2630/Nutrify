const express =require('express')
const router=express.Router()

const {addFoodTrack,myTrack,myTrackDate}=require('../controllers/trackController')

const {middleware,adminMiddleware}=require('../middlewares/Authmiddleware')

router.post("/addFoodTrack",middleware,addFoodTrack)
router.get("/myTrack/:id",middleware,myTrack)
router.get("/myTrack/:date/:userId",middleware,myTrackDate)

module.exports=router;