import express from 'express';
import {getAllPoems, addPoem, editPoem, getCategories, favouritePoems, addToFavourites} from "../controllers/poemController.js"
import { Router } from 'express';

const poemRouter = express.Router();

poemRouter.get("/poems", getAllPoems);
poemRouter.post("/addPoem", addPoem);
poemRouter.patch("/editPoem", editPoem);
poemRouter.get('/categories', getCategories)
poemRouter.post("/addToFavourites", addToFavourites)
poemRouter.get("/favouritePoems", favouritePoems)


export default poemRouter;