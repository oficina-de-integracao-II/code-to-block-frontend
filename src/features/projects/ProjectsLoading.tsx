import antennaTip from '../../assets/mascot/thinking/antenna-tip.svg';
import body from '../../assets/mascot/thinking/body.svg';
import eye from '../../assets/mascot/thinking/eye.svg';

/** Mascote Beep "Pensando", com as camadas e posições do protótipo. */
function ThinkingBeep() {
  return (
    <div aria-hidden="true" className="relative size-14 shrink-0">
      <div className="absolute top-[2.1px] left-[27.3px] h-[7px] w-[1.4px] bg-ink" />
      <img src={antennaTip} alt="" className="absolute top-0 left-[25.55px] size-[4.9px]" />
      <img src={body} alt="" className="absolute top-[8.4px] left-[3.5px] h-[45.5px] w-[49px]" />
      <div
        className="absolute top-[47.6px] left-[47.6px] size-[6.3px] rounded-[2.1px]
                   border-[1.05px] border-ink bg-[#e84040]"
      />
      <img src={eye} alt="" className="absolute top-[21px] left-[12.25px] size-[10.5px]" />
      <img src={eye} alt="" className="absolute top-[21px] left-[33.25px] size-[10.5px]" />
      <div className="absolute top-[39.2px] left-[21px] h-[7px] w-[14px] overflow-hidden">
        <div
          className="absolute top-[2.8px] left-[2.1px] h-[1.4px] w-[9.8px] rounded-[0.7px] bg-ink"
        />
      </div>
    </div>
  );
}

/** Lista carregando, como no frame "S06 Carregando". */
export function ProjectsLoading() {
  return (
    <div role="status" className="flex flex-col gap-4">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex items-center gap-4 rounded-16 bg-[#f5f7fc] p-4">
          <div className="h-8 w-20 shrink-0 rounded-lg bg-[#e0e5f2]" />
          <div className="flex flex-col gap-2">
            <div className="h-4 w-[140px] rounded bg-[#e0e5f2]" />
            <div className="h-3 w-[100px] rounded bg-[#ebedf7]" />
          </div>
        </div>
      ))}
      <ThinkingBeep />
      <p className="text-base text-ink-muted">Procurando seus projetos...</p>
    </div>
  );
}
