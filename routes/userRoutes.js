import express from 'express';
import {createUser, loginUser, getUser, logoutUser, deleteUser, editUser} from "../controllers/userController.js"
import { Router } from 'express';
import {requireAuth} from '../middleware/auth.js';

const userRouter = express.Router();

userRouter.post("/createUser", createUser);
userRouter.post("/loginUser", loginUser);
userRouter.get("/getUser", requireAuth, getUser);
userRouter.post("/logout", requireAuth, logoutUser);
userRouter.delete("/deleteUser", requireAuth, deleteUser);
userRouter.patch("/editUser", requireAuth, editUser);

export default userRouter;