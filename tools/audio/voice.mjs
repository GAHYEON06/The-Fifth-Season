import {KokoroTTS} from 'kokoro-js';
import {readFileSync} from 'node:fs';
const tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'cpu'});
for(const film of ['Opening','Ending']){
 const lines=JSON.parse(readFileSync('tools/audio/'+film+'Lines.json'));
 for(const [i,line] of lines.entries()){
  const a=await tts.generate(line,{voice:'bm_george',speed:0.94});
  await a.save(process.argv[2]+'/'+film.toLowerCase()+'_'+String(i+1).padStart(2,'0')+'.wav');
  console.log(film,i,a.audio.length/a.sampling_rate);
 }
}
