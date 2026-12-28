// 웹 차단 Chrome 확장 프로그램 설치 안내 — zip 을 받아 "압축해제된 확장 프로그램 로드"로 설치한다
// 설치 여부는 확장에 ping 을 보내 확인한다 (설치돼 있으면 안내를 접어 둔다)

"use client";
import { useEffect, useState } from "react";
import {
  BLOCK_EXTENSION_ID,
  isBlockExtensionInstalled,
} from "@/lib/api/blockExtension";

const ZIP_URL = "/jolgsm-block-extension.zip";

export function BlockExtensionGuide() {
  const [installed, setInstalled] = useState<boolean | null>(null); // null = 확인 중

  const check = () => {
    setInstalled(null);
    void isBlockExtensionInstalled().then(setInstalled);
  };

  useEffect(() => {
    let alive = true;
    void isBlockExtensionInstalled().then((ok) => alive && setInstalled(ok));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="mt-4 rounded-xl border border-gray-300 bg-white p-4 text-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium text-gray-900 dark:text-gray-100">
            웹 차단 확장 프로그램 (Chrome · Edge)
          </p>
          <p className="mt-0.5 text-xs text-gray-400">
            {installed === null
              ? "설치 여부 확인 중…"
              : installed
                ? "✓ 설치되어 있어요. 세션 중 차단 목록의 사이트가 막혀요."
                : "설치하면 세션 중 차단 목록의 사이트가 막히고, 접속하면 딴짓으로 기록돼요."}
          </p>
        </div>
        <a
          href={ZIP_URL}
          download
          className="min-h-11 shrink-0 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-600"
        >
          {installed ? "다시 받기" : "확장 프로그램 받기"}
        </a>
      </div>

      {installed !== true && (
        <>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
            ⚠️ 받은 zip 파일은 반드시 압축을 풀어야 해요. zip 파일 그대로는
            설치되지 않아요.
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-gray-500 dark:text-gray-400">
            <li>
              위 버튼으로 zip 파일을 받고 <b>압축을 풉니다</b>. (파일을 우클릭 →
              &lsquo;모두 압축 풀기&rsquo; → jolgsm-block-extension 폴더가
              생겨요)
            </li>
            <li>
              주소창에{" "}
              <code className="rounded bg-gray-200 px-1 dark:bg-gray-700">
                chrome://extensions
              </code>{" "}
              (Edge는{" "}
              <code className="rounded bg-gray-200 px-1 dark:bg-gray-700">
                edge://extensions
              </code>
              )를 입력해 엽니다.
            </li>
            <li>
              오른쪽 위(Edge는 왼쪽 아래)의 &lsquo;개발자 모드&rsquo;를 켭니다.
            </li>
            <li>
              &lsquo;압축해제된 확장 프로그램을 로드합니다&rsquo;를 눌러,
              1번에서 <b>압축을 푼 폴더</b>(zip 파일이 아니라
              jolgsm-block-extension 폴더)를 선택합니다.
            </li>
            <li>
              이 페이지로 돌아와 아래 &lsquo;다시 확인&rsquo;을 누릅니다. 확장
              ID가{" "}
              <code className="rounded bg-gray-200 px-1 dark:bg-gray-700">
                {BLOCK_EXTENSION_ID}
              </code>{" "}
              로 보이면 정상입니다.
            </li>
          </ol>
        </>
      )}

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={check}
          className="min-h-11 shrink-0 whitespace-nowrap rounded-xl border border-gray-300 px-3 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          다시 확인
        </button>
        {installed === false && (
          <span className="text-xs text-amber-500">
            아직 설치되지 않았어요. 설치 후 이 버튼을 눌러 주세요.
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-gray-400">
        확장은 이 사이트(JolGSM)와만 통신하고, 차단 목록과 세션 정보만 사용해요.
        크롬을 켤 때 &lsquo;개발자 모드 확장 프로그램&rsquo; 경고가 뜨는데, 닫고
        쓰면 돼요.
      </p>
    </div>
  );
}
