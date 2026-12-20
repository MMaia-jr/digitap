// @vitest-environment jsdom
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {act,cleanup,render,screen} from '@testing-library/react';
const engine=vi.hoisted(()=>({handlers:{} as Record<string,()=>void>,remove:vi.fn()}));
vi.mock('maplibre-gl',()=>({Map:class{addControl(){} on(name:string,handler:()=>void){engine.handlers[name]=handler;}remove(){engine.remove();}getZoom(){return 9;}},NavigationControl:class{},AttributionControl:class{},addProtocol:vi.fn(),setWorkerUrl:vi.fn()}));
vi.mock('pmtiles',()=>({Protocol:class{tile=vi.fn();}}));
import {NativeTerritoryMap} from '../../src/components/NativeTerritoryMap';
beforeEach(()=>{vi.useFakeTimers();vi.stubGlobal('WebGL2RenderingContext',class{});engine.handlers={};engine.remove.mockClear();});
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();});
async function initialize(){render(<NativeTerritoryMap onSelect={()=>{}}/>);await act(async()=>{await vi.advanceTimersByTimeAsync(0);});expect(engine.handlers.load).toBeTypeOf('function');}
it('ends loading and disposes the renderer when worker preparation never completes',async()=>{await initialize();await act(async()=>{await vi.advanceTimersByTimeAsync(16000);});expect(screen.queryByText('Carregando a malha municipal…')).toBeNull();expect(screen.getByText('Mapa gráfico indisponível neste navegador.')).toBeTruthy();expect(engine.remove).toHaveBeenCalledTimes(1);});
it('handles an asynchronous map error without leaving an endless loader',async()=>{await initialize();await act(async()=>{engine.handlers.error?.();});expect(screen.getByText('Mapa gráfico indisponível neste navegador.')).toBeTruthy();expect(engine.remove).toHaveBeenCalledTimes(1);});
it('clears the preparation timeout after the native map is ready',async()=>{await initialize();await act(async()=>{engine.handlers.load();await vi.advanceTimersByTimeAsync(16000);});expect(screen.getByRole('button',{name:'Enquadrar Itaperuna'})).toBeTruthy();expect(engine.remove).not.toHaveBeenCalled();});

it('does not revive a failed renderer when a late load event arrives',async()=>{await initialize();await act(async()=>{engine.handlers.error?.();engine.handlers.load();});expect(screen.queryByRole('button',{name:'Enquadrar Itaperuna'})).toBeNull();expect(screen.getByText('Mapa gráfico indisponível neste navegador.')).toBeTruthy();});
