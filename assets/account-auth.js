import { createAuthClient } from "https://esm.sh/@neondatabase/auth";
const auth=createAuthClient("https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth");
const $=id=>document.getElementById(id);
let mode="login";
function feedback(message,kind=""){const el=$("accountFeedback");if(!el)return;el.textContent=message;el.className="classroom-feedback"+(kind?" "+kind:"")}
function setMode(next){
 mode=next;
 $("accountLoginTab")?.classList.toggle("active",mode==="login");
 $("accountSignupTab")?.classList.toggle("active",mode==="signup");
 $("accountTitle").textContent=mode==="login"?"Welcome back":"Create your free account";
 $("accountSubtitle").textContent=mode==="login"?"Enter your email address and password to continue.":"Enter your email address and choose a password to start learning.";
 $("accountSubmit").textContent=mode==="login"?"Login":"Create account";
 $("accountPassword").autocomplete=mode==="login"?"current-password":"new-password";
 $("accountEmail").autocomplete="email";
 feedback("");
}
function errorMessage(e){
 const detail=e?.message||e?.error?.message||e?.response?.data?.message||e?.data?.message||e?.statusText;
 return detail?String(detail):"We could not complete that request. Please check your email address, password and connection, then try again.";
}
async function submit(e){
 e.preventDefault();
 const email=$("accountEmail").value.trim().toLowerCase(),password=$("accountPassword").value;
 if(!email){feedback("Enter your email address.","error");$("accountEmail").focus();return}
 if(!$("accountEmail").checkValidity()){feedback("Enter a valid email address.","error");$("accountEmail").focus();return}
 if(password.length<8){feedback("Your password must contain at least 8 characters.","error");$("accountPassword").focus();return}
 const button=$("accountSubmit");button.disabled=true;feedback(mode==="login"?"Signing you in…":"Creating your account…");
 try{
  if(mode==="login"){
   const result=await auth.signIn.email({email,password});
   if(result?.error)throw result.error;
   feedback("Login successful. Opening your Ethan Code menu…","success");
   window.location.assign("my-classroom.html");
  }else{
   const result=await auth.signUp.email({name:email.split("@")[0],email,password});
   if(result?.error)throw result.error;
   if(result?.data?.user||result?.data?.session||result?.user){
    feedback("Account created successfully. Opening your Ethan Code menu…","success");
    window.location.assign("my-classroom.html");
   }else{
    const login=await auth.signIn.email({email,password});
    if(login?.error)throw login.error;
    feedback("Account created successfully. Opening your Ethan Code menu…","success");
    window.location.assign("my-classroom.html");
   }
  }
 }catch(err){console.error("Ethan Code account action failed:",err);feedback(errorMessage(err),"error")}
 finally{button.disabled=false}
}
$("accountLoginTab")?.addEventListener("click",()=>setMode("login"));
$("accountSignupTab")?.addEventListener("click",()=>setMode("signup"));
$("accountForm")?.addEventListener("submit",submit);
(async()=>{
 try{
  const session=await auth.getSession();
  if(session?.error)throw session.error;
  const user=session?.data?.user||session?.data?.session?.user||session?.user;
  // Keep the account form neutral when a valid session already exists.
 }catch(err){console.warn("Ethan Code session check:",err);feedback("Enter your email address and password to sign in or create an account.")}
})();
