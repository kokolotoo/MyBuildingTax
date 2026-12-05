import Spinner from "@/Helpers/Spinner";
import GameContent from "@/Component/Game/GameContent";
import useGameController from "@/Hooks/useGameController";

const Game = () => {
    const { isReady, user, loading, contentProps } = useGameController();
    if (!isReady || !user || loading) return <Spinner />;

    return <GameContent {...contentProps} />;
};

export default Game;
