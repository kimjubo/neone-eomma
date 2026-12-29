# 너네 엄마

엄마 육성 시뮬레이터. 엄마는 고를 수 없습니다.

**플레이: https://kimjubo.github.io/neone-eomma/**

![첫 화면](img/og.jpg)

너는 고3이고, 룰렛이 정해 준 엄마와 3월부터 이듬해 2월까지 산다. 엄마가 일하고 살림하는 동안 체력, 정신력, 모성애가 줄어든다. 수업이 끝난 뒤의 시간을 알바, 집안일, 공부, 선물, 여행에 나눠 쓴다.

## 실행

빌드가 없다. 폴더를 아무 정적 서버로 열면 된다.

```
npx serve .
```

## 파일

| 파일 | 내용 |
|---|---|
| `data.js` | 엄마, 일과, 선물, 사건 등 모든 데이터 |
| `sim.js` | 규칙 (화면과 분리되어 있다) |
| `scene.js`, `people.js` | 3D 집과 일터, 인물과 동작 |
| `ui.js`, `style.css` | 화면 |
| `sound.js` | 배경음과 효과음 |

3D는 [three.js](https://threejs.org), 글꼴은 [Galmuri](https://github.com/quiple/galmuri)와 Song Myung, 그림은 Adobe Firefly로 만들었다.
