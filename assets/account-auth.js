import { createAuthClient } from "https://esm.sh/@neondatabase/auth";
const auth=createAuthClient("https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth");
const $=id=>document.getElementById(id);
let mode="login",pendingVerification=false;
function feedback(message,kind=""){const el=$("accountFeedback");el.textContent=message;el.className="classroom-feedback"+(kind?" "+kind:"")}
function setMode(next){
 mode=next;pendingVerification=false;
 $("accountLoginTab").classList.toggle("active",mode==="login");
 $("accountSignupTab").classList.toggle("active",mode==="signup");
 $("accountNameWrap").hidden=mode!=="signup";
 $("accountOtpWrap").hidden=true;$("accountVerify").hidden=true;$("accountSubmit").hidden=false;
 $("accountTitle").textContent=mode==="login"?"Welcome back":"Create your free account";
 $("accountSubtitle").textContent=mode==="login"?"Sign in to continue where you left off.":"Join Ethan Code and keep your learning progress connected.";
 $("accountSubmit").textContent=mode==="login"?"Sign in":"Create account";
 $("accountPassword").autocomplete=mode==="login"?"current-password":"new-password";
 feedback("");
}
function errorMessage(e){return e?.message||e?.error?.message||"We could not complete that request. Please try again."}
async function goToClassroom(){window.location.href="my-classroom.html"}
async function submit(e){
 e.preventDefault();
 const email=$("accountEmail").value.trim(),password=$("accountPassword").value,name=$("accountName").value.trim();
 if(!email||!password){feedback("Enter your email address and password.","error");return}
 if(mode==="signup"&&!pendingVerification&&!name){feedback("Enter your full name to create an account.","error");return}
 if(password.length<8){feedback("Your password must contain at least 8 characters.","error");return}
 const button=$("accountSubmit");button.disabled=true;
 try{
  if(mode==="login"){
   const result=await auth.signIn.email({email,password});if(result?.error)throw result.error;
   feedback("Signed in successfully. Opening your classroom…","success");await goToClassroom();
  }else{
   const result=await auth.signUp.email({name,email,password});if(result?.error)throw result.error;
   pendingVerification=true;$("accountOtpWrap").hidden=false;$("accountVerify").hidden=false;
   button.hidden=true;feedback("Account created. Enter the verification code sent to "+email+".","success");
  }
 }catch(err){feedback(errorMessage(err),"error")}finally{button.disabled=false}
}
async function verify(){
 const email=$("accountEmail").value.trim(),otp=$("accountOtp").value.trim(),button=$("accountVerify");
 if(!email||!otp){feedback("Enter the email address and verification code.","error");return}
 button.disabled=true;
 try{
  const result=await auth.emailOtp.verifyEmail({email,otp});if(result?.error)throw result.error;
  const login=await auth.signIn.email({email,password:$("accountPassword").value});if(login?.error)throw login.error;
  feedback("Your email is verified. Welcome to Ethan Code!","success");await goToClassroom();
 }catch(err){feedback(errorMessage(err),"error")}finally{button.disabled=false}
}
$("accountLoginTab").addEventListener("click",()=>setMode("login"));
$("accountSignupTab").addEventListener("click",()=>setMode("signup"));
$("accountForm").addEventListener("submit",submit);
$("accountVerify").addEventListener("click",verify);
(async()=>{try{const session=await auth.getSession();const user=session?.data?.user||session?.data?.session?.user||session?.user;if(user){feedback("You are already signed in. Opening your classroom…","success");setTimeout(goToClassroom,350)}}catch(_){}})();
