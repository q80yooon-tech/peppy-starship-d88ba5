def field(id,en,ar,typ,**kwargs): return dict(id=id,label=[en,ar],type=typ,**kwargs)
def select(id,en,ar,choices,default=None):
 return field(id,en,ar,'select',choices=choices,default=default or choices[0][0])
def num(id,en,ar,default,min=0,max=10000,step=1):
 return field(id,en,ar,'number',default=default,min=min,max=max,step=step)
def text(id,en,ar,default='',max=100):return field(id,en,ar,'text',default=default,maxlength=max)
def color(id,en,ar,default):return field(id,en,ar,'color',default=default)
def opts(*x):return [(str(v),str(v),str(v)) for v in x]
quality=select('quality','Video quality','جودة الفيديو',[('standard','Standard','متوسطة'),('high','High','عالية'),('small','Smaller file','حجم أصغر')])
vformat=select('format','Output format','صيغة الناتج',opts('mp4','webm','mov','avi','mkv'))
aformat=select('format','Output format','صيغة الناتج',opts('mp3','wav','aac','flac','ogg'))
aformat2=select('format','Output format','صيغة الناتج',opts('mp3','wav'))
bitrate=select('bitrate','Audio bitrate (lossy formats)','معدل البت للصوت (الصيغ المضغوطة)',[(str(v),str(v)+' kbps',str(v)+' kbps') for v in (128,96,192,256,320)])
start=num('start','Start (seconds)','البداية (ثوانٍ)',0,0,14400,.01)
end=num('end','End (seconds; 0 = file end)','النهاية (ثوانٍ؛ 0 = نهاية الملف)',0,0,14400,.01)
speed=select('speed','Speed multiplier','مضاعف السرعة',opts('1.25','0.5','0.75','1','1.5','2'))
width=num('width','Width (pixels)','العرض (بكسل)',1280,64,1920,2)
height=num('height','Height (pixels)','الارتفاع (بكسل)',720,64,1920,2)
angle=select('angle','Clockwise rotation','التدوير باتجاه عقارب الساعة',opts('90','180','270'))
position=select('position','Position','الموضع',[('br','Bottom right','أسفل اليمين'),('bl','Bottom left','أسفل اليسار'),('tr','Top right','أعلى اليمين'),('tl','Top left','أعلى اليسار')])
mark=text('mark','Watermark text','نص العلامة المائية','Pink PDF Plus',60)
imgformat=select('format','Output format','صيغة الناتج',opts('png','jpg','webp'))
settings={
 'video-converter':[vformat,quality],
 'trim-video':[start,end,quality],
 'cut-video':[num('start','Remove start (seconds)','بداية الحذف (ثوانٍ)',1,0,14400,.01),num('end','Remove end (seconds)','نهاية الحذف (ثوانٍ)',2,0,14400,.01),quality],
 'merge-video':[width,height,quality],
 'compress-video':[select('height','Maximum height','أقصى ارتفاع',opts(720,480,360,240,1080)),select('quality','Compression quality','جودة الضغط',[('small','Smaller file','حجم أصغر'),('standard','Standard','متوسطة'),('high','High','عالية')])],
 'crop-video':[select('ratio','Centered crop aspect ratio','نسبة الاقتصاص المركزي',opts('1:1','9:16','16:9','4:5')),quality],
 'resize-video':[width,height,quality],
 'rotate-video':[angle,quality],
 'mute-video':[],
 'video-speed':[speed,quality],
 'reverse-video':[quality],
 'video-to-audio':[aformat,bitrate],
 'video-to-gif':[start,num('end','End (seconds)','النهاية (ثوانٍ)',3,0.01,14400,.01),num('width','GIF width','عرض GIF',480,120,720),num('fps','Frames per second','إطارات في الثانية',10,5,20)],
 'gif-to-video':[quality],
 'video-frame':[start,select('format','Image format','صيغة الصورة',opts('png','jpg'))],
 'video-watermark':[mark,position,quality],
 'video-filters':[select('filter','Filter','الفلتر',[('gray','Grayscale','أبيض وأسود'),('sepia','Sepia','سيبيا'),('contrast','Contrast','تباين'),('bright','Brightness','سطوع'),('mirror','Mirror horizontally','انعكاس أفقي')]),quality],
 'video-add-audio':[quality],
 'media-info':[],
 'audio-converter':[aformat,bitrate],
 'trim-audio':[start,end,aformat2,bitrate],
 'merge-audio':[aformat2,bitrate],
 'audio-volume':[num('volume','Volume (%)','مستوى الصوت (%)',100,0,200),aformat2,bitrate],
 'audio-speed':[speed,aformat2,bitrate],
 'audio-normalize':[aformat2,bitrate],
 'reverse-audio':[aformat2,bitrate],
 'audio-fade':[num('fadein','Fade-in (seconds)','مدة التدرج في البداية (ثوانٍ)',1,0,60,.1),num('fadeout','Fade-out (seconds)','مدة التدرج في النهاية (ثوانٍ)',2,0,60,.1),aformat2,bitrate],
 'image-rotate':[angle,imgformat],
 'image-flip':[select('axis','Mirror direction','اتجاه الانعكاس',[('h','Horizontal','أفقي'),('v','Vertical','رأسي')]),imgformat],
 'image-filter':[select('filter','Filter','الفلتر',[('gray','Grayscale','أبيض وأسود'),('sepia','Sepia','سيبيا'),('bright','Brightness','سطوع'),('contrast','Contrast','تباين')]),num('intensity','Intensity (%)','الشدة (%)',75,0,200),imgformat],
 'image-watermark':[mark,position,color('color','Text color','لون النص','#ffffff'),num('opacity','Opacity (%)','العتامة (%)',85,5,100),imgformat],
 'image-pixelate':[num('block','Pixel block size','حجم مربعات البكسل',16,2,100),imgformat],
 'image-color-key':[color('key','Background color','لون الخلفية','#00ff00'),num('tolerance','Color tolerance','سماح اللون',60,0,255)],
 'image-color-picker':[],
 'pdf-page-numbers':[num('number','First page number','رقم الصفحة الأولى',1,0,100000),select('position','Position','الموضع',[('center','Bottom center','أسفل الوسط'),('br','Bottom right','أسفل اليمين'),('bl','Bottom left','أسفل اليسار')])],
 'pdf-watermark':[text('mark','Watermark (Latin text)','العلامة المائية (نص لاتيني)','DRAFT',40),num('opacity','Opacity (%)','العتامة (%)',20,5,70)],
 'pdf-remove-pages':[text('pages','Page numbers and ranges','أرقام الصفحات والنطاقات','2',1000)],
 'pdf-reorder-pages':[text('pages','New sequence of pages','الترتيب الجديد للصفحات','1',1000)],
 'pdf-metadata':[],
 'word-counter':[],
 'case-converter':[select('mode','Transformation','التحويل',[('upper','UPPERCASE','حروف كبيرة'),('lower','lowercase','حروف صغيرة'),('title','Title Case','حالة العنوان'),('space','Normalize spaces','توحيد المسافات')])],
 'json-formatter':[select('mode','Style','النمط',[('pretty','Pretty print (2 spaces)','تنسيق بمسافتين'),('min','Minify','تصغير')])],
 'csv-to-json':[],
 'base64-tool':[select('mode','Operation','العملية',[('encode','Encode','ترميز'),('decode','Decode','فك الترميز')])],
 'url-encoder':[select('mode','Operation','العملية',[('encode','Encode','ترميز'),('decode','Decode','فك الترميز')])],
 'hash-generator':[select('mode','Algorithm','الخوارزمية',opts('SHA-256','SHA-384','SHA-512'))],
 'password-generator':[num('length','Password length','طول كلمة المرور',24,12,128),select('mode','Character set','مجموعة الأحرف',[('all','Letters, digits & symbols','أحرف وأرقام ورموز'),('alnum','Letters & digits','أحرف وأرقام')])],
 'duplicate-lines':[select('mode','Comparison','المقارنة',[('exact','Exact text','مطابقة حرفية'),('ignore','Ignore case','تجاهل حالة الأحرف')]),select('blanks','Empty lines','الأسطر الفارغة',[('remove','Remove','حذف'),('keep','Keep one','إبقاء سطر واحد')])],
 'unix-timestamp':[select('mode','Conversion direction','اتجاه التحويل',[('seconds','Unix seconds → date','ثواني Unix ← تاريخ'),('milliseconds','Unix milliseconds → date','مللي ثانية Unix ← تاريخ'),('date','ISO date → Unix','تاريخ ISO ← Unix')])]
}
