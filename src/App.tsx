import Grain from './ui/Grain';
import { TEXT } from './config';

export default function App() {
  return (
    <>
      <div className="screen"><p className="title">{TEXT.entryTitle}</p></div>
      <Grain />
    </>
  );
}
