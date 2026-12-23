import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Gamepad2,
  Share2,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const SCREENSHOTS = [
  {
    src: '/src/assets/images/trible_promo_hero_1798055121318.jpg',
    title: 'استاد ضخم وجودة 3D',
    sub: 'مدرجات ممتلئة وإضاءة ليلية سينمائية',
  },
  {
    src: '/src/assets/images/trible_promo_fpv_1798055121561.jpg',
    title: 'منظور أول يتتبع الكرة',
    sub: 'مهنة لاعب ومهنة حارس مرمى بكاميرا FPV',
  },
  {
    src: '/src/assets/images/trible_promo_squad_1798055122798.jpg',
    title: 'التشكيلة والانتقالات والبلتز',
    sub: 'سوق انتقالات 2026 وكروت لاعبين وأونلاين',
  },
];

const PLAY_DESCRIPTION_AR = `Trible Football — تجربة كرة القدم ثلاثية الأبعاد الأحدث بنكهة عربية كاملة!
• 7 دوريات عالمية وعربية + دوري أبطال أوروبا وأفريقيا وآسيا.
• أحدث انتقالات الموسم وسوق انتقالات مفتوح لبناء تشكيلتك المخصصة.
• تسديدة بلتز كيرلر (Blitz Curler) بدوران ساحر + نظام مطاردة وضغط عالٍ (Chase).
• تعليق عربي حماسي بصوت فارس عوض وأجواء جماهيرية حقيقية.
• لعب أونلاين مالتي بلاير بغرف خاصة أو مطابقة سريعة + دعم كامل للعب أوفلاين بدون نت.
• مهن كاملة: مدرب، لاعب منظور أول، حارس مرمى منظور أول، وبطولة ضربات الجزاء.`;

export const StorePromoPanel: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [copied, setCopied] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const handleCopyKit = () => {
    navigator.clipboard
      ?.writeText(`App Name: Trible Football\nPackage ID: com.triblefootball.app\n\n${PLAY_DESCRIPTION_AR}`)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <div className="w-full h-full grid grid-cols-12 gap-2.5 min-h-0 overflow-hidden">
      {/* Left: Promo Video + Store Screenshots */}
      <div className="col-span-7 h-full flex flex-col gap-2 min-h-0 overflow-hidden">
        <div className="relative flex-1 min-h-[150px] border-2 border-[#ffd900]/75 bg-black overflow-hidden">
          <video
            src="/trible-promo.mp4"
            poster="/src/assets/images/trible_promo_hero_1798055121318.jpg"
            autoPlay
            loop
            muted
            playsInline
            controls
            className="w-full h-full object-cover"
          />
          <div className="pointer-events-none absolute top-2 right-2 bg-[#060d24]/90 border border-[#ffd900] px-2.5 py-0.5 text-[10px] font-black text-[#ffd900]">
            فيديو ترويجي رسمي · Trible Football
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 shrink-0 h-[108px] sm:h-[124px]">
          {SCREENSHOTS.map((shot) => (
            <div
              key={shot.src}
              className="relative border border-white/25 bg-[#060d24] overflow-hidden"
            >
              <img
                src={shot.src}
                alt={shot.title}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-[#060d24]/88 px-1.5 py-1">
                <div className="text-[10px] font-black text-[#ffd900] truncate">{shot.title}</div>
                <div className="text-[8px] text-white/75 truncate">{shot.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Install PWA (Offline) + Guide + Google Play Store Kit */}
      <div className="col-span-5 h-full flex flex-col gap-2 min-h-0 overflow-y-auto pl-0.5">
        {/* Offline & App Install Card */}
        <div className="border-2 border-[#00e5ff]/75 bg-[#060d24]/94 p-3 flex flex-col gap-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="Trible Football"
                className="w-11 h-11 border border-[#ffd900] shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-black text-[#ffd900] truncate">Trible Football</div>
                <div className="text-[10px] text-white/70 font-bold truncate">
                  com.triblefootball.app · أوفلاين + أونلاين
                </div>
              </div>
            </div>
            <div
              className={`flex items-center gap-1 px-2 py-1 text-[10px] font-bold border shrink-0 ${
                isOnline
                  ? 'border-[#10b981] bg-[#064e3b]/60 text-[#6ee7b7]'
                  : 'border-[#f59e0b] bg-[#78350f]/60 text-[#fcd34d]'
              }`}
            >
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span>{isOnline ? 'متصل' : 'أوفلاين'}</span>
            </div>
          </div>

          {isInstalled ? (
            <div className="flex items-center gap-1.5 px-2.5 py-2 bg-[#064e3b]/70 border border-[#10b981] text-xs font-black text-white">
              <CheckCircle2 size={15} className="text-[#6ee7b7]" />
              <span>التطبيق مثبت بالفعل ويعمل بدون نت!</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="w-full py-2 bg-[#ffd900] hover:bg-[#ffe338] text-[#060d24] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download size={15} />
              <span>تثبيت اللعبة على الجهاز (تعمل أوفلاين)</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIosGuide((v) => !v)}
              className="w-full py-2 bg-[#00e5ff] text-[#060d24] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 size={14} />
              <span>طريقة التثبيت على آيفون (Safari)</span>
            </button>
          ) : (
            <div className="px-2.5 py-1.5 bg-[#0a1538] border border-white/15 text-[10px] text-white/80 font-bold leading-relaxed">
              اللعبة جاهزة للعمل أوفلاين بعد أول تحميل. لتثبيتها على الأندرويد اضغط قائمة المتصفح ثم «تثبيت التطبيق».
            </div>
          )}

          {showIosGuide && (
            <div className="p-2 bg-[#0a1538] border border-[#00e5ff]/50 text-[10px] text-white/90 leading-relaxed font-bold">
              اضغط زر المشاركة (Share) في Safari ثم اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).
            </div>
          )}

          <a
            href="/trible-football-project.zip"
            download="trible-football-project.zip"
            className="w-full py-2 bg-[#10b981] hover:bg-[#34d399] text-[#060d24] font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download size={15} />
            <span>تحميل ملف اللعبة الكامل للنسخ (ZIP · 5.5 MB)</span>
          </a>
        </div>

        {/* Game Controls & Features Guide */}
        <div className="border border-white/20 bg-[#060d24]/92 p-3 flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-black text-[#ffd900]">
            <Gamepad2 size={14} />
            <span>شرح اللعبة والتحكم السريع</span>
          </div>
          <ul className="text-[10px] text-white/85 flex flex-col gap-1 leading-relaxed font-semibold">
            <li><span className="text-[#ffd900] font-black">بلتز (F / R):</span> تسديدة منحنية بدوران سحري نحو الزاوية التسعين.</li>
            <li><span className="text-[#00e5ff] font-black">مطاردة (V):</span> اضغط مطولاً أثناء الدفاع للركض التلقائي خلف حامل الكرة وخطفها.</li>
            <li><span className="text-[#6ee7b7] font-black">تمرير / بينية (J / U):</span> تمرير دقيق لأقدام الزميل مع تبديل تلقائي سلس.</li>
            <li><span className="text-white font-black">الكاميرا:</span> منظور أول يتتبع الكرة تلقائياً + ديناميك + تلفزيون.</li>
            <li><span className="text-white font-black">الانتقالات:</span> افتح تبويب التشكيلة ← سوق الانتقالات لضم أي نجم لناديك.</li>
          </ul>
        </div>

        {/* Honest Google Play Publishing Kit */}
        <div className="border border-[#ffd900]/45 bg-[#081331]/94 p-3 flex flex-col gap-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#ffd900]">
              <Smartphone size={14} />
              <span>حزمة النشر على Google Play</span>
            </div>
            <button
              type="button"
              onClick={handleCopyKit}
              className="flex items-center gap-1 px-2 py-1 bg-[#1532b8] hover:bg-[#1e40db] border border-white/25 text-[10px] font-bold cursor-pointer"
            >
              <Copy size={11} />
              <span>{copied ? 'تم النسخ!' : 'نسخ الوصف'}</span>
            </button>
          </div>
          <p className="text-[10px] text-white/80 leading-relaxed font-semibold">
            الرفع الفعلي لمتجر Google Play يتم من حساب المطور الخاص بك على Play Console:
            انشر اللعبة أولاً (زر Publish)، ثم غلّف الرابط باستخدام{' '}
            <span className="font-mono-num text-[#00e5ff]">Bubblewrap / TWA</span> أو{' '}
            <span className="font-mono-num text-[#00e5ff]">PWABuilder</span> لإنشاء ملف{' '}
            <span className="font-mono-num text-[#ffd900]">AAB</span> جاهز للرفع باسم{' '}
            <span className="text-[#ffd900] font-black">Trible Football</span>.
          </p>
          <p className="text-[9px] text-white/60 whitespace-pre-line leading-relaxed border-t border-white/10 pt-1.5">
            {PLAY_DESCRIPTION_AR}
          </p>
        </div>
      </div>
    </div>
  );
};
