import express from 'express';
import {createUser, loginUser, getUser, logoutUser} from "../controllers/userController.js"
import { Router } from 'express';

const userRouter = express.Router();

userRouter.post("/createUser", createUser);
userRouter.post("/loginUser", loginUser);
userRouter.get("/getUser", getUser);
userRouter.post("/logout", logoutUser);


export default userRouter;