const express=require('express')
const router = express.Router();

const {Foods,Search,AddNewFood}=require('../controllers/foodControllers')

const {adminMiddleware,middleware}=require('../middlewares/Authmiddleware')

router.post("/addnewfood",middleware,adminMiddleware,AddNewFood)
router.get('/foods/:name',middleware,Search)
router.get("/foods",middleware,Foods)

module.exports=router;