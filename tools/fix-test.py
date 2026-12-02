from pathlib import Path
p=Path('tools/browser-test.mjs');s=p.read_text(encoding='utf-8').replace("c.applySeason('flora',{x:7,z:25});c.state.cycleStep=3;t.aimAt(8,0,24)","c.applySeason('flora',{x:8.5,z:24.5});c.state.cycleStep=3;t.aimAt(8.5,0,24.5)");p.write_text(s,encoding='utf-8')
