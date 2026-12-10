"""Reconstrói o experimento offline em diretório temporário exclusivo."""
import pathlib,subprocess,tempfile,sys
R=pathlib.Path(__file__).resolve().parent

def main():
 with tempfile.TemporaryDirectory(prefix='digitap-pv02-',dir='/private/tmp') as directory:
  temporary=pathlib.Path(directory)
  subprocess.run(['swiftc','-module-cache-path',str(temporary/'swift-cache'),str(R/'raster.swift'),'-o',str(temporary/'raster')],check=True)
  binary=str(temporary/'raster')
  for width in [200,260,320]:
   subprocess.run([binary,'prepare',str(R/'inputs/referencia_frontal.png'),str(R/f'evidence/raster-{width}'),str(width),'0','0','1890','1410'],check=True)
   subprocess.run(['node',str(R/'convert.cjs'),str(width)],check=True)
  subprocess.run(['node',str(R/'tonal.cjs')],check=True)
  subprocess.run(['node',str(R/'finish.cjs')],check=True,stdout=open(R/'evidence/composicao.json','w'))
  subprocess.run([binary,'render',str(R/'igreja_ascii_semantica.txt'),str(R/'preview_ascii.png'),str(R/'mapa_glifos.json')],check=True)
  subprocess.run([binary,'render',str(R/'igreja_ascii_puro.txt'),str(R/'evidence/ascii-puro-colorido.png'),str(R/'mapa_glifos.json')],check=True)
  subprocess.run([binary,'compare',str(R/'inputs/referencia_frontal.png'),str(R/'evidence/ascii-puro-colorido.png'),str(R/'preview_ascii.png'),str(R/'evidence/comparacao_visual.png')],check=True)
  subprocess.run([sys.executable,str(R/'build_explorer.py')],check=True)
  subprocess.run([sys.executable,str(R/'build_art_view.py')],check=True)
  subprocess.run(['node','--test',str(R/'tests/compositor.test.cjs'),str(R/'tests/asciify.test.cjs')],check=True)
  subprocess.run([sys.executable,str(R/'tests/verify_outputs.py')],check=True)

if __name__=="__main__":
 main()
