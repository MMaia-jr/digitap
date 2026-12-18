import core from '../../../plugins/digitap-connect/references/instructions.json';
export const connectPurposes=Object.entries(core.purposes).map(([id,value])=>({id,label:value.label}));
export function connectInstructions(purpose='conhecimento',correction=false){
 const task=core.purposes[purpose as keyof typeof core.purposes]??core.purposes.conhecimento;
 return [(correction?core.retry:core.preparation),task.instruction,'Modelo sintético (substitua pelo material autorizado):',JSON.stringify(core.example)].join('\n\n');
}
