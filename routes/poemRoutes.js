import express from 'express';
import {getAllPoems, addPoem, editPoem, favouritePoems, addToFavourites, deletePoem, searchPoems, getPoemById} from "../controllers/poemController.js"
import { Router } from 'express';
import {requireAuth} from '../middleware/auth.js';

const poemRouter = express.Router();

poemRouter.get("/poems", getAllPoems);
poemRouter.post("/addPoem", requireAuth, addPoem);
poemRouter.patch("/editPoem/:id", requireAuth, editPoem);
poemRouter.post("/addToFavourites", requireAuth, addToFavourites)
poemRouter.get("/favouritePoems", requireAuth, favouritePoems)
poemRouter.delete("/deletePoem/:id", requireAuth, deletePoem)
poemRouter.get("/poems/search", searchPoems);
poemRouter.get("/poems/:id", getPoemById);


export default poemRouter;