document.addEventListener('site:language',function(){
 const link=document.getElementById('priority-open');
 if(link)link.href='priority/index.html?lang='+document.documentElement.lang;
});
