import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
it('portable Connect uses the original schema, instructions and explicitly synthetic example',()=>{
 const pins={
  'references/instructions.json':'b265a4333522d8af7f3b42bc2c5f8ec5492843684221bbd5311243043689d24f',
  'references/memory-import.schema.json':'a66b3942d0f142aee9b169eeda37b812418f15d66929165145b76573d44e5179',
  'examples/branding-sintetico.json':'0b45af19a78289731d62b05b0a2cd7ca29b5c5b565b10bf2b8a91001ac86def5',
 };
 for(const [path,sha] of Object.entries(pins))expect(createHash('sha256').update(readFileSync('plugins/digitap-connect/'+path)).digest('hex')).toBe(sha);
});
it('shared provenance explicitly distinguishes historical source from sanitized excerpt',()=>{
 const index=JSON.parse(readFileSync('tests/fixtures/mvp-historical-evidence.json','utf8'));
 expect(index.kind).toBe('SANITIZED_HISTORICAL_EXCERPTS_NOT_CURRENT_HOMOLOGATION');
 expect(index.sources).toHaveLength(7);
 for(const source of index.sources){expect(source.originalSha256).toMatch(/^[a-f0-9]{64}$/);expect(source.excerptSha256).toBe(createHash('sha256').update(source.excerpt).digest('hex'));expect(source.locator).toBeTruthy();}
});
it('lint distingue saída gerada do perfil MVP dos fontes que continuam sob verificação',async()=>{
 const {ESLint}=await import('eslint');const lint=new ESLint();
 expect(await lint.isPathIgnored('.next-mvp01/server/app/page.js')).toBe(true);
 expect(await lint.isPathIgnored('src/app/page.tsx')).toBe(false);
});
