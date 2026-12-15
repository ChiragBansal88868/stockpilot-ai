import sys,csv,json,io
from openpyxl import Workbook, load_workbook
mode,fmt=sys.argv[1:]
data=sys.stdin.buffer.read()
if mode=='read':
    if fmt=='xlsx':
        import zipfile
        if sum(x.file_size for x in zipfile.ZipFile(io.BytesIO(data)).infolist())>12000000: raise ValueError()
        rows=load_workbook(io.BytesIO(data),read_only=True).active.values
    else: rows=csv.reader(io.StringIO(data.decode('utf-8-sig')))
    result=[]
    for row in rows:
        if len(result)>5000 or len(row)>8: raise ValueError()
        result.append(row)
    print(json.dumps(result,default=str))
else:
    rows=json.loads(data)
    if fmt=='xlsx':
        w=Workbook()
        for row in rows:w.active.append(row)
        buf=io.BytesIO();w.save(buf);sys.stdout.buffer.write(buf.getvalue())
    else:
        out=io.StringIO()
        csv.writer(out).writerows(rows)
        sys.stdout.buffer.write(out.getvalue().encode('utf-8-sig'))

