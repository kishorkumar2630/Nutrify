const limiter= require('express-rate-limit')

const rateLimit=limiter.rateLimit({
    windowMs:5*60*1000,
    limit:5,
    message:"please try again after 5 mins"
})

module.exports=rateLimit