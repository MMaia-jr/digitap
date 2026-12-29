import {expect,it} from 'vitest';
import Ajv from 'ajv';
import schema from '../../plugins/digitap-connect/references/memory-import.schema.json';
import example from '../../plugins/digitap-connect/examples/branding-sintetico.json';
import {parseMemory} from '../../src/lib/memory/domain';
// The installed Ajv 6 validates the common draft-07/2020 keyword subset used
// here. Calendar semantics and authorization belong to the real importer.
const {$schema,...keywords}=schema;
const validate=new Ajv({allErrors:true}).compile(keywords);
it('accepts the original synthetic example also accepted by the real content parser',()=>{
 expect(parseMemory(example.records[0].content).public).toBe(false);
 expect(validate(example),JSON.stringify(validate.errors)).toBe(true);
 expect($schema).toBe('https://json-schema.org/draft/2020-12/schema');
});
it('rejects a control character and markup rather than ordinary authorship',()=>{
 const good=structuredClone(example);good.agent.name='Preparador humano e IA';
 expect(validate(good),JSON.stringify(validate.errors)).toBe(true);
 good.agent.name='Inválido'+String.fromCharCode(1);expect(validate(good)).toBe(false);
 good.agent.name='<script>';expect(validate(good)).toBe(false);
});
