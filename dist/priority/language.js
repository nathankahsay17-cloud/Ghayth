document.addEventListener('site:language',function(){
 for(const item of document.querySelectorAll('#night-open,#night-home')){
  item.href='decision/index.html?lang='+document.documentElement.lang;
 }
 const blend=document.getElementById('blend-open');
 if(blend)blend.href='blend/index.html?lang='+document.documentElement.lang;
 const link=document.getElementById('priority-open');
 if(link)link.href='priority/index.html?lang='+document.documentElement.lang;
});
