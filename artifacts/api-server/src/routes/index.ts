import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import storageRouter from "./storage";
import usersRouter from "./users";
import trashSpotsRouter from "./trashSpots";
import cleanupsRouter from "./cleanups";
import leaderboardRouter from "./leaderboard";
import teamsRouter from "./teams";
import partnersRouter from "./partners";
import rewardsRouter from "./rewards";
import exploreRouter from "./explore";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(storageRouter);
router.use(usersRouter);
router.use(trashSpotsRouter);
router.use(cleanupsRouter);
router.use(leaderboardRouter);
router.use(teamsRouter);
router.use(partnersRouter);
router.use(rewardsRouter);
router.use(exploreRouter);
router.use(adminRouter);

export default router;
