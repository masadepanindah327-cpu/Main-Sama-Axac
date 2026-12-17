import Match from "../../../components/play/match";
import { games } from "../../../lib/games";

export const dynamicParams = false;

export function generateStaticParams() {
  return games.map((g) => ({ game: g.id }));
}

export async function generateMetadata({ params }) {
  const { game } = await params;
  return { title: `${games.find((g) => g.id === game).name} | Main Sama Axac` };
}

export default async function Page({ params }) {
  const { game } = await params;
  return <Match id={game} />;
}
