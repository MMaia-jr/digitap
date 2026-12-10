// Ponte raster nativa do experimento, sem instalação de bibliotecas.
import AppKit
import Foundation
let args=CommandLine.arguments
if args.count < 2 { print("Uso: raster prepare entrada saida colunas x y largura altura | raster render txt png"); exit(0) }
func bitmap(_ width:Int,_ height:Int)->NSBitmapImageRep {
 return NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:width,pixelsHigh:height,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:width*4,bitsPerPixel:32)!
}
func withBitmap(_ b:NSBitmapImageRep,_ draw:()->Void){
 NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:b);draw();NSGraphicsContext.restoreGraphicsState()
}
if args[1]=="prepare" {
 let input=args[2],output=args[3],cols=Int(args[4])!,x=Int(args[5])!,y=Int(args[6])!,w=Int(args[7])!,h=Int(args[8])!
 let image=NSImage(contentsOfFile:input)!,rep=image.representations[0],ih=rep.pixelsHigh
 image.size=NSSize(width:rep.pixelsWide,height:rep.pixelsHigh)
 let rows=Int((Double(cols)*Double(h)/Double(w)*0.55).rounded()),cw=10,ch=18
 let b=bitmap(cols*cw,rows*ch)
 withBitmap(b){NSColor.white.setFill();NSRect(x:0,y:0,width:b.pixelsWide,height:b.pixelsHigh).fill();image.draw(in:NSRect(x:0,y:0,width:b.pixelsWide,height:b.pixelsHigh),from:NSRect(x:x,y:ih-y-h,width:w,height:h),operation:.sourceOver,fraction:1,respectFlipped:false,hints:[.interpolation:NSImageInterpolation.high])}
 try Data(bytes:b.bitmapData!,count:b.bytesPerRow*b.pixelsHigh).write(to:URL(fileURLWithPath:output+".rgba"))
 let crop=bitmap(w,h)
 withBitmap(crop){image.draw(in:NSRect(x:0,y:0,width:w,height:h),from:NSRect(x:x,y:ih-y-h,width:w,height:h),operation:.sourceOver,fraction:1,respectFlipped:false,hints:nil)}
 try crop.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:output+".png"))
 var glyphs:[[String:Any]]=[]
 for code in 32...126 {
  let g=bitmap(cw,ch),text=String(UnicodeScalar(code)!),font=NSFont(name:"Menlo",size:16)!
  withBitmap(g){NSColor.white.setFill();NSRect(x:0,y:0,width:cw,height:ch).fill();let attributes:[NSAttributedString.Key:Any]=[.font:font,.foregroundColor:NSColor.black];let size=text.size(withAttributes:attributes);text.draw(at:NSPoint(x:(Double(cw)-size.width)/2,y:(Double(ch)-size.height)/2),withAttributes:attributes)}
  var ink:[Double]=[];for py in 0..<ch {for px in 0..<cw {let c=g.colorAt(x:px,y:py)!.usingColorSpace(.deviceRGB)!;ink.append(1-Double(c.redComponent))}}
  glyphs.append(["char":text,"inkDensity":ink])
 }
 let meta:[String:Any]=["width":cols,"height":rows,"pixelWidth":cols*cw,"pixelHeight":rows*ch,"photoWidth":w,"photoHeight":h,"cellWidth":cw,"cellHeight":ch,"font":"Menlo 16","crop":[x,y,w,h],"glyphs":glyphs]
 try JSONSerialization.data(withJSONObject:meta,options:[.sortedKeys]).write(to:URL(fileURLWithPath:output+".json"))
 print("prepared \(cols)x\(rows)")
} else if args[1]=="render" {
 let lines=try String(contentsOfFile:args[2],encoding:.utf8).split(separator:"\n",omittingEmptySubsequences:false).dropLast().map(String.init)
 let w=lines[0].count*10,h=lines.count*18,b=bitmap(w,h)
 var colors:[String]=[]
 if args.count>4 { let obj=try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:args[4]))) as! [String:Any];colors=obj["colors"] as! [String] }
 withBitmap(b){NSColor(calibratedRed:0.02,green:0.04,blue:0.08,alpha:1).setFill();NSRect(x:0,y:0,width:w,height:h).fill();let font=NSFont(name:"Menlo",size:16)!;let attrs:[NSAttributedString.Key:Any]=[.font:font,.foregroundColor:NSColor(calibratedRed:0.45,green:0.8,blue:1,alpha:1)];for (y,line) in lines.enumerated(){for (x,c) in line.enumerated(){var cellAttrs=attrs
 if !colors.isEmpty { let hex=colors[y*lines[0].count+x].dropFirst();let n=Int(hex,radix:16)!;cellAttrs[.foregroundColor]=NSColor(calibratedRed:Double((n>>16)&255)/255,green:Double((n>>8)&255)/255,blue:Double(n&255)/255,alpha:1) }
 String(c).draw(at:NSPoint(x:x*10,y:h-(y+1)*18-1),withAttributes:cellAttrs)}}}
 try b.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:args[3]));print("rendered \(w)x\(h)")
}

if args[1]=="compare" {
 let paths=Array(args[2...4]),labels=["Fotografia de referencia","ASCII puro","ASCII semantico"],cellW=1000,cellH=785
 let b=bitmap(cellW*3,cellH)
 withBitmap(b){NSColor(calibratedRed:0.02,green:0.04,blue:0.08,alpha:1).setFill();NSRect(x:0,y:0,width:cellW*3,height:cellH).fill();for (i,p) in paths.enumerated(){let image=NSImage(contentsOfFile:p)!;image.draw(in:NSRect(x:i*cellW,y:0,width:cellW,height:745),from:.zero,operation:.sourceOver,fraction:1);labels[i].draw(at:NSPoint(x:i*cellW+16,y:755),withAttributes:[.font:NSFont.monospacedSystemFont(ofSize:18,weight:.regular),.foregroundColor:NSColor.white])}}
 try b.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:args[5]));print("comparison rendered")
}
