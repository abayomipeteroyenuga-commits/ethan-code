import { createAuthClient } from "https://esm.sh/@neondatabase/auth";
const auth=createAuthClient("https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth");
const $=id=>document.getElementById(id);
let mode="login",pendingVerification=false;
function feedback(message,kind=""){const el=$("accountFeedback");if(!el)return;el.textContent=message;el.className="classroom-feedback"+(kind?" "+kind:"")}
function setMode(next){
 mode=next;pendingVerification=false;
 $("accountLoginTab")?.classList.toggle("active",mode==="login");
 $("accountSignupTab")?.classList.toggle("active",mode==="signup");
 $("accountNameWrap").hidden=mode!=="signup";
 $("accountOtpWrap").hidden=true;$("accountVerify").hidden=true;$("accountSubmit").hidden=false;
 $("accountTitle").textContent=mode==="login"?"Welcome back":"Create your free account";
 $("accountSubtitle").textContent=mode==="login"?"Login to continue your learning journey.":"Join Ethan Code and keep your learning progress connected.";
 $("accountSubmit").textContent=mode==="login"?"Login":"Create account";
 $("accountPassword").autocomplete=mode==="login"?"current-password":"new-password";
 feedback("");
}
function errorMessage(e){
 const detail=e?.message||e?.error?.message||e?.response?.data?.message||e?.data?.message||e?.statusText;
 return detail?String(detail):"We could not complete that request. Please check your details and connection, then try again.";
}
function validEmail(email){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
function goToClassroom(){window.location.assign("my-classroom.html")}
async function submit(e){
 e.preventDefault();
 const email=$("accountEmail").value.trim(),password=$("accountPassword").value,name=$("accountName").value.trim();
 if(!validEmail(email)){feedback("Enter a valid email address.","error");$("accountEmail").focus();return}
 if(password.length<8){feedback("Your password must contain at least 8 characters.","error");$("accountPassword").focus();return}
 if(mode==="signup"&&!name){feedback("Enter your full name to create an account.","error");$("accountName").focus();return}
 const button=$("accountSubmit");button.disabled=true;feedback(mode==="login"?"Signing you in…":"Creating your account…");
 try{
  if(mode==="login"){
   const result=await auth.signIn.email({email,password});
   if(result?.error)throw result.error;
   feedback("Login successful. Opening your classroom…","success");
   goToClassroom();
  }else{
   const result=await auth.signUp.email({name,email,password});
   if(result?.error)throw result.error;
   pendingVerification=true;
   $("accountOtpWrap").hidden=false;$("accountVerify").hidden=false;
   button.hidden=true;
   feedback("Your account has been created. Enter the verification code sent to "+email+".","success");
   $("accountOtp").focus();
  }
 }catch(err){console.error("Ethan Code account action failed:",err);feedback(errorMessage(err),"error")}
 finally{button.disabled=false}
}
async function verify(){
 const email=$("accountEmail").value.trim(),otp=$("accountOtp").value.trim(),password=$("accountPassword").value,button=$("accountVerify");
 if(!validEmail(email)||!otp){feedback("Enter your email address and the verification code.","error");return}
 button.disabled=true;feedback("Verifying your email…");
 try{
  const result=await auth.emailOtp.verifyEmail({email,otp});
  if(result?.error)throw result.error;
  const login=await auth.signIn.email({email,password});
  if(login?.error)throw login.error;
  feedback("Your email is verified. Welcome to Ethan Code! Opening your classroom…","success");
  goToClassroom();
 }catch(err){console.error("Ethan Code email verification failed:",err);feedback(errorMessage(err),"error")}
 finally{button.disabled=false}
}
$("accountLoginTab")?.addEventListener("click",()=>setMode("login"));
$("accountSignupTab")?.addEventListener("click",()=>setMode("signup"));
$("accountForm")?.addEventListener("submit",submit);
$("accountVerify")?.addEventListener("click",verify);
(async()=>{
 try{
  const session=await auth.getSession();
  if(session?.error)throw session.error;
  const user=session?.data?.user||session?.data?.session?.user||session?.user;
  if(user){feedback("You are already signed in. Opening your classroom…","success");setTimeout(goToClassroom,450)}
 }catch(err){console.warn("Ethan Code session check:",err);feedback("You can sign in or create an account below.")}
})();
