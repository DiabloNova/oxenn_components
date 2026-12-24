"use client";  
  
import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";  
import {  
  PARTICLE_AGENT_STATES,  
  ParticleAgent,  
  type ParticleAgentState,  
} from "@/components/ui/particle-agent";  
  
export default function ParticleAgentDemo() {  
  const [state, setState] = useState<ParticleAgentState>("idle");
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleStateKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex = index;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (index + 1) % PARTICLE_AGENT_STATES.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = (index - 1 + PARTICLE_AGENT_STATES.length) % PARTICLE_AGENT_STATES.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = PARTICLE_AGENT_STATES.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const next = PARTICLE_AGENT_STATES[nextIndex];
    setState(next.id);
    buttonRefs.current[nextIndex]?.focus();
  };  
  
  return (  
    <div className="relative flex min-h-[640px] w-full flex-col items-center justify-end overflow-hidden rounded-3xl bg-black p-4">  
      <ParticleAgent state={state} className="absolute inset-0" />  
  
      <div  
        role="radiogroup"  
        aria-label="Agent state"  
        className="relative flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-white/10 bg-white/5 p-1.5 backdrop-blur-md"  
      >  
        {PARTICLE_AGENT_STATES.map((item, index) => (  
          <button
            key={item.id}
            ref={(element) => {
              buttonRefs.current[index] = element;
            }}
            id={`state-${item.id}`}
            type="button"
            role="radio"
            aria-checked={state === item.id}
            tabIndex={state === item.id ? 0 : -1}
            title={item.note}
            onClick={() => setState(item.id)}
            onKeyDown={(event) => handleStateKeyDown(event, index)}
            className={`rounded-xl px-3 py-1.5 text-xs transition-colors ${  
              state === item.id  
                ? "bg-white/15 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"  
                : "text-white/55 hover:text-white"  
            }`}  
          >  
            {item.label}  
          </button>  
        ))}  
      </div>  
    </div>  
  );  
}
