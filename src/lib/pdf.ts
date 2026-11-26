import { PDFDocument,StandardFonts,rgb } from 'pdf-lib';
import sharp from 'sharp';
import { Appliance } from './vault';
import { readAsset } from './storage';
import { dateLabel } from './warranty';
export async function claimPacket(item:Appliance){const pdf=await PDFDocument.create();pdf.setTitle(`${item.name} - Warranty Claim Packet`);pdf.setAuthor('VaultKeep');const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);let page=pdf.addPage([595,842]),y=785;
 const clean=(s:string)=>s.replace(/[^\x20-\x7E\n]/g,' ');
 const line=(text:string,size=11,strong=false)=>{const words=clean(text).split(/\s+/);let row='';for(const word of words){if((strong?bold:font).widthOfTextAtSize(`${row} ${word}`,size)>495&&row){draw(row,size,strong);row=word;}else row+=(row?' ':'')+word;}draw(row,size,strong);};
 const draw=(text:string,size:number,strong:boolean)=>{if(y<65){page=pdf.addPage([595,842]);y=785;}page.drawText(text,{x:48,y,size,font:strong?bold:font,color:rgb(.10,.17,.22)});y-=size+9;};
 line('VAULTKEEP',13,true);line('APPLIANCE WARRANTY & SERVICE CLAIM PACKET',16,true);y-=15;
 for(const [key,value] of Object.entries({Appliance:item.name,Room:item.roomLocation,Brand:item.brand,'Model number':item.modelNumber,'Serial number':item.serialNumber,'Purchase date':dateLabel(item.purchaseDate),Retailer:item.retailerName,'Purchase price':`${item.currency} ${item.purchasePrice.toFixed(2)}`}))line(`${key}: ${value||'Not recorded'}`);
 y-=15;line('COMPONENT WARRANTY COVERAGE',13,true);for(const c of item.coverages)line(`${c.componentName} | ${c.durationMonths} months | ${dateLabel(c.startDate)} to ${dateLabel(c.endDate)} | ${c.status.replaceAll('_',' ')}`);
 line('Warranty dates are estimated from your purchase date - verify exact terms with brand support.',9);
 y-=15;line('SERVICE HISTORY',13,true);if(!item.services.length)line('No service visits recorded.');for(const s of item.services){line(`${dateLabel(s.serviceDate)} | ${s.serviceType.replaceAll('_',' ')} | ${s.technicianOrVendor} | ${item.currency} ${s.cost.toFixed(2)}`,10,true);line(s.notes||'No additional notes.',10);}
 if(item.notes){y-=10;line('OWNER NOTES',13,true);line(item.notes);}
 for(const [label,url] of [['INVOICE / BILL',item.invoiceImageUrl],['SERIAL-NUMBER STICKER',item.serialStickerImageUrl]] as const){if(!url)continue;const {data,mime}=await readAsset(url);if(mime==='application/pdf'){const source=await PDFDocument.load(data);for(const copied of await pdf.copyPages(source,source.getPageIndices()))pdf.addPage(copied);continue;}page=pdf.addPage([595,842]);y=785;line(label,14,true);const bytes=await sharp(data,{limitInputPixels:40000000}).png().toBuffer();const img=await pdf.embedPng(bytes);const fit=img.scale(Math.min(499/img.width,680/img.height));page.drawImage(img,{x:(595-fit.width)/2,y:70+(680-fit.height)/2,width:fit.width,height:fit.height});}
 pdf.getPages().forEach((p,i)=>p.drawText(`VaultKeep | Generated ${new Date().toISOString().slice(0,10)} | ${i+1} / ${pdf.getPageCount()}`,{x:48,y:28,size:8,font,color:rgb(.4,.45,.5)}));return pdf.save();
}
