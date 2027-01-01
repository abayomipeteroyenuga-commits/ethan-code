import { createAuthClient } from "https://esm.sh/@neondatabase/auth";
const auth=createAuthClient("https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth");
const $=id=>document.getElementById(id);
let mode="login";
const USER_DOMAIN="users.ethancode.invalid";
function feedback(message,kind=""){const el=$("accountFeedback");if(!el)return;el.textContent=message;el.className="classroom-feedback"+(kind?" "+kind:"")}
function setMode(next){
 mode=next;
 $("accountLoginTab")?.classList.toggle("active",mode==="login");
 $("accountSignupTab")?.classList.toggle("active",mode==="signup");
 $("accountTitle").textContent=mode==="login"?"Welcome back":"Create your free account";
 $("accountSubtitle").textContent=mode==="login"?"Enter your username and password to continue.":"Choose a username and password to start learning.";
 $("accountSubmit").textContent=mode==="login"?"Login":"Create account";
 $("accountPassword").autocomplete=mode==="login"?"current-password":"new-password";
 $("accountUsername").autocomplete=mode==="login"?"username":"username";
 feedback("");
}
function errorMessage(e){
 const detail=e?.message||e?.error?.message||e?.response?.data?.message||e?.data?.message||e?.statusText;
 return detail?String(detail):"We could not complete that request. Please check your username, password and connection, then try again.";
}
function normalizeIdentity(value){
 const identity=value.trim();
 if(identity.includes("@"))return identity;
 return identity.toLowerCase()+"@"+USER_DOMAIN;
}
function validUsername(value){return /^[a-zA-Z0-9._-]{3,24}$/.test(value)}
async function submit(e){
 e.preventDefault();
 const username=$("accountUsername").value.trim(),password=$("accountPassword").value;
 if(!username){feedback("Enter your username.","error");$("accountUsername").focus();return}
 if(!username.includes("@")&&!validUsername(username)){feedback("Use 3–24 characters: letters, numbers, dots, underscores or hyphens.","error");$("accountUsername").focus();return}
 if(password.length<8){feedback("Your password must contain at least 8 characters.","error");$("accountPassword").focus();return}
 const button=$("accountSubmit");button.disabled=true;feedback(mode==="login"?"Signing you in…":"Creating your account…");
 try{
  const email=normalizeIdentity(username);
  if(mode==="login"){
   const result=await auth.signIn.email({email,password});
   if(result?.error)throw result.error;
   feedback("Login successful. You are signed in. Choose any page from the navigation menu.","success");
  }else{
   const result=await auth.signUp.email({name:username,email,password});
   if(result?.error)throw result.error;
   if(result?.data?.user||result?.data?.session||result?.user){
    feedback("Account created successfully. You are ready to learn. Choose any page from the navigation menu.","success");
   }else{
    const login=await auth.signIn.email({email,password});
    if(login?.error)throw login.error;
    feedback("Account created successfully. You are signed in.","success");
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
  if(user){feedback("You are already signed in. Choose any page from the navigation menu.","success")}
 }catch(err){console.warn("Ethan Code session check:",err);feedback("Enter your username and password to sign in or create an account.")}
})();
