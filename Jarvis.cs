using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Media;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;
using Microsoft.Win32;
using NAudio.Wave;

class Jarvis : Form {
 const string Config=@"Software\JarvisVoice", Run=@"Software\Microsoft\Windows\CurrentVersion\Run";
 const string Lib="libvosk.dll";
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern IntPtr vosk_model_new(string path);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern IntPtr vosk_recognizer_new(IntPtr model,float rate);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern IntPtr vosk_recognizer_new_grm(IntPtr model,float rate,byte[] grammar);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern int vosk_recognizer_accept_waveform(IntPtr r,byte[] buf,int len);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern IntPtr vosk_recognizer_result(IntPtr r);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern void vosk_recognizer_reset(IntPtr r);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern void vosk_recognizer_free(IntPtr r);
 [DllImport(Lib,CallingConvention=CallingConvention.Cdecl)] static extern void vosk_model_free(IntPtr m);
 readonly string[] names={"калькулятор","блокнот","браузер","ютуб","телеграм","гугл","шахматы"};
 readonly string[] aliases={"калькулятор|calculator","блокнот|notepad","браузер|интернет","ютуб|ютьюб|youtube","телеграмм?|telegram","гугл[ае]?|google|карты|maps","шахмат(?:ы|ах|ами|ную|ная)?|chess(?:\\.com)?"};
 readonly string[] targets={Path.Combine(Environment.SystemDirectory,"calc.exe"),Path.Combine(Environment.SystemDirectory,"notepad.exe"),"https://www.google.com/","https://www.youtube.com/","https://web.telegram.org/","https://www.google.com/","https://www.chess.com/"};
 readonly RegistryKey prefs=Registry.CurrentUser.CreateSubKey(Config);
 readonly NotifyIcon tray=new NotifyIcon();
 readonly Button mic=new Button();
 readonly Label status=new Label();
 readonly CheckBox[] permissions=new CheckBox[7];
 readonly object gate=new object();
 readonly Timer timeout=new Timer{Interval=9000};
 readonly MenuItem pause=new MenuItem();
 readonly SoundPlayer reply=new SoundPlayer(Path.Combine(Application.StartupPath,"yes.wav"));
 IntPtr model,wake,command,active;
 WaveInEvent input;
 bool exiting,background;
 [STAThread] static void Main(string[] args){
  using(var mutex=new System.Threading.Mutex(false,"Local\\JarvisVoiceApp")){
   try { if(!mutex.WaitOne(0)){MessageBox.Show("Джарвис уже работает. Откройте его значок в трее.");return;} } catch(System.Threading.AbandonedMutexException){}
   Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
   Directory.SetCurrentDirectory(Application.StartupPath);
   Application.Run(new Jarvis(args.Length>0 && args[0]=="/tray"));
  }
 }
 bool Saved(string name){return (int)prefs.GetValue(name,0)==1;}
 void Save(string name,bool value){prefs.SetValue(name,value?1:0);}
 T Put<T>(T c,string text,int x,int y,int w,int h) where T:Control {
  c.Text=text;c.SetBounds(x,y,w,h);Controls.Add(c);return c;
 }
 void Reveal(){Show();WindowState=FormWindowState.Normal;Activate();}
 Jarvis(bool auto){
  background=auto;Text="Джарвис";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);StartPosition=FormStartPosition.CenterScreen;
  Font=new Font("Segoe UI",10);BackColor=Color.FromArgb(10,17,34);ForeColor=Color.White;ClientSize=new Size(468,500);MaximizeBox=false;FormBorderStyle=FormBorderStyle.FixedSingle;
  Put(new Label{Font=new Font("Segoe UI",20,FontStyle.Bold)},"Джарвис",24,18,410,45);
  Put(status,"Микрофон выключен",26,71,422,32).ForeColor=Color.SkyBlue;
  Put(new Label(),"Скажите «Джарвис». После ответа «Да, слушаю» произнесите, например, «Открой блокнот». Звук обрабатывается на ПК и не сохраняется.",26,109,416,72);
  Put(mic,"Включить микрофон",26,190,416,43);mic.FlatStyle=FlatStyle.Flat;mic.FlatAppearance.BorderSize=0;mic.BackColor=Color.RoyalBlue;mic.Click+=Toggle;
  Put(new Label(),"Разрешить открывать голосом",26,251,410,26);
  string[] labels={"Калькулятор","Блокнот","Браузер","YouTube","Telegram Web","Google","Chess.com"};
  for(int i=0;i<names.Length;i++){
   int j=i;var box=Put(new CheckBox(),labels[i],26+212*(i%2),282+32*(i/2),205,28);permissions[i]=box;box.Checked=Saved(names[i]);box.CheckedChanged+=delegate{Save(names[j],box.Checked);};
  }
  var start=Put(new CheckBox(),"Запускать при входе в Windows",26,410,416,28);
  using(var key=Registry.CurrentUser.CreateSubKey(Run))start.Checked=key.GetValue("JarvisVoice")!=null;
  start.CheckedChanged+=delegate{using(var key=Registry.CurrentUser.CreateSubKey(Run)){if(start.Checked)key.SetValue("JarvisVoice","\""+Application.ExecutablePath+"\" /tray");else key.DeleteValue("JarvisVoice",false);}};
  Put(new Label{ForeColor=Color.LightSteelBlue},"Крестик сворачивает окно в трей. Для остановки выберите «Выход» в меню значка рядом с часами.",26,441,418,50);
  tray.Icon=Icon;tray.Text="Джарвис • Микрофон выключен";tray.DoubleClick+=delegate{Reveal();};pause.Text=mic.Text;pause.Click+=Toggle;
  tray.ContextMenu=new ContextMenu(new[]{new MenuItem("Открыть Джарвис",delegate{Reveal();}),pause,new MenuItem("Выход",delegate{exiting=true;Close();})});tray.Visible=true;
  timeout.Tick+=delegate{Ready();};
  Shown+=delegate{if(Saved("Listening"))StartMic();if(background&&input!=null)Hide();};
  FormClosing+=(s,e)=>{if(!exiting&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Hide();tray.ShowBalloonTip(2500,"Джарвис",status.Text,ToolTipIcon.Info);}};
  FormClosed+=delegate{StopMic();tray.Visible=false;tray.Dispose();reply.Dispose();prefs.Dispose();if(wake!=IntPtr.Zero)vosk_recognizer_free(wake);if(command!=IntPtr.Zero)vosk_recognizer_free(command);if(model!=IntPtr.Zero)vosk_model_free(model);};
 }
 void Toggle(object sender,EventArgs e){if(input==null)StartMic();else{Save("Listening",false);StopMic();}}
 void State(string text){status.Text=text;tray.Text="Джарвис • "+text;}
 void StopMic(){timeout.Stop();WaveInEvent old;lock(gate){old=input;input=null;active=IntPtr.Zero;}if(old!=null){old.StopRecording();old.Dispose();}State("Микрофон выключен");pause.Text=mic.Text="Включить микрофон";}
 IntPtr Grammar(string phrases){var p=vosk_recognizer_new_grm(model,16000,Encoding.UTF8.GetBytes("[\""+phrases.Replace("|","\",\"")+"\",\"[unk]\"]\0"));if(p==IntPtr.Zero)throw new Exception("Ошибка словаря");return p;}
 void StartMic(){try{
   if(WaveIn.DeviceCount==0)throw new Exception("Микрофон не найден");
   if(model==IntPtr.Zero){model=vosk_model_new("vosk-model-small-ru-0.22");if(model==IntPtr.Zero)throw new Exception("Не удалось загрузить модель");}
   if(wake==IntPtr.Zero)wake=Grammar("джарвис|джервис|сервис");
   if(command==IntPtr.Zero){command=vosk_recognizer_new(model,16000);if(command==IntPtr.Zero)throw new Exception("Не удалось загрузить распознаватель команд");}
   reply.Load();var capture=new WaveInEvent{DeviceNumber=-1,WaveFormat=new WaveFormat(16000,16,1),BufferMilliseconds=80,NumberOfBuffers=5};input=capture;
   capture.DataAvailable+=Samples;
   capture.RecordingStopped+=delegate{if(input==capture){StopMic();Reveal();MessageBox.Show("Запись остановлена. Проверьте микрофон и включите его снова.");}};
   Ready();capture.StartRecording();Save("Listening",true);mic.Text=pause.Text="Выключить микрофон";
  }catch(Exception ex){StopMic();background=false;Reveal();MessageBox.Show("Проверьте разрешение на микрофон для классических приложений Windows.\n"+ex.Message,"Джарвис");}}
 void Ready(){timeout.Stop();if(input==null)return;lock(gate){vosk_recognizer_reset(wake);active=wake;}State("Жду слово «Джарвис»");}
 void Samples(object sender,WaveInEventArgs e){
  lock(gate){if(input!=sender||active==IntPtr.Zero)return;
   if(vosk_recognizer_accept_waveform(active,e.Buffer,e.BytesRecorded)!=1)return;
   var ptr=vosk_recognizer_result(active);int n=0;while(Marshal.ReadByte(ptr,n)!=0)n++;byte[] data=new byte[n];Marshal.Copy(ptr,data,0,n);
   var text=System.Text.RegularExpressions.Regex.Match(Encoding.UTF8.GetString(data),"\"text\"\\s*:\\s*\"([^\"]*)\"").Groups[1].Value.Trim();
   if(text==""||text=="[unk]")return;
   bool listening=active==command;
   if(!listening&&text!="джарвис"&&text!="джервис")return;
   active=IntPtr.Zero;
   BeginInvoke((Action)delegate{if(input!=sender)return;if(listening){if(!timeout.Enabled)return;Ready();Execute(text);return;}
    State("Да, слушаю…");try{reply.PlaySync();}catch{SystemSounds.Asterisk.Play();}
    lock(gate){vosk_recognizer_reset(command);active=command;}timeout.Start();
   });
  }
 }
 void Execute(string text){
  text=System.Text.RegularExpressions.Regex.Replace(text.Trim().ToLowerInvariant().Replace('ё','е'),@"[.,!?;:«»]+"," ");
  text=System.Text.RegularExpressions.Regex.Replace(text,@"\s+"," ").Trim();
  if(System.Text.RegularExpressions.Regex.IsMatch(text,@"(?:^|\s)(?:не|отмена|отмени|стоп)(?:\s|$)"))return;
  int target=-1;
  for(int i=0;i<aliases.Length;i++){
   if(!System.Text.RegularExpressions.Regex.IsMatch(text,@"(?:^|\s)(?:"+aliases[i]+@")(?:\s|$)"))continue;
   if(target>=0&&target!=i)return;
   target=i;
  }
  if(target<0)return;
  if(!permissions[target].Checked){Reveal();MessageBox.Show("Сначала разрешите открывать «"+permissions[target].Text+"» в окне Джарвиса.");return;}
  try{Process.Start(new ProcessStartInfo(targets[target]){UseShellExecute=true});}catch(Exception ex){MessageBox.Show(ex.Message,"Не удалось открыть");}
 }
}
