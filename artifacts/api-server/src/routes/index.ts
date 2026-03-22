import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import storageRouter from "./storage";
import usersRouter from "./users";
import trashSpotsRouter from "./trashSpots";
import cleanupsRouter from "./cleanups";
import leaderboardRouter from "./leaderboard";
import teamsRouter from "./teams";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(storageRouter);
router.use(usersRouter);
router.use(trashSpotsRouter);
router.use(cleanupsRouter);
router.use(leaderboardRouter);
router.use(teamsRouter);

export default router;
