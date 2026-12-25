const r = String.raw;
const round = (x, d = 0) => Number(x.toFixed(d));

export default [
  {
    slug: "toan-cong-thuc-trong-tam",
    subject: "Toán",
    title: "Công thức trọng tâm Toán 12",
    compact: true,
    intro: "Công thức hay dùng khi ôn thi tốt nghiệp THPT theo chương trình 2018.",
    sections: [
      ["1. Khảo sát hàm số", r`
<ul>
<li>$f'(x) > 0$ trên khoảng $K$ thì $f$ đồng biến trên $K$; $f'(x) < 0$ trên $K$ thì $f$ nghịch biến trên $K$.</li>
<li>$f'$ đổi dấu từ dương sang âm khi qua $x_0$: $x_0$ là điểm cực đại. Đổi từ âm sang dương: $x_0$ là điểm cực tiểu.</li>
<li>Giá trị lớn nhất, nhỏ nhất trên đoạn $[a; b]$: tính $f$ tại $a$, $b$ và tại các điểm trong $(a; b)$ mà $f' = 0$ hoặc không tồn tại, rồi so sánh.</li>
</ul>
<table><tr><th>Tiệm cận</th><th>Cách nhận biết</th></tr>
<tr><td>Đứng $x = x_0$</td><td>Ít nhất một giới hạn một bên của $f$ tại $x_0$ bằng $+\infty$ hoặc $-\infty$</td></tr>
<tr><td>Ngang $y = y_0$</td><td>$\lim_{x \to +\infty} f(x) = y_0$ hoặc $\lim_{x \to -\infty} f(x) = y_0$</td></tr>
<tr><td>Xiên $y = ax + b$ ($a \ne 0$)</td><td>$a = \lim_{x \to \pm\infty} \frac{f(x)}{x}$, &nbsp; $b = \lim_{x \to \pm\infty} [f(x) - ax]$</td></tr></table>
<p><b>Dễ sai:</b> hàm $y = \frac{ax+b}{cx+d}$ ($c \ne 0$, $ad - bc \ne 0$) đơn điệu trên từng khoảng xác định, không đơn điệu trên cả tập xác định.</p>`],
      ["2. Nguyên hàm và tích phân", r`
<table><tr><th>Hàm số</th><th>Nguyên hàm</th><th>Hàm số</th><th>Nguyên hàm</th></tr>
<tr><td>$x^{\alpha}$ ($\alpha \ne -1$)</td><td>$\frac{x^{\alpha+1}}{\alpha+1} + C$</td><td>$\frac{1}{x}$</td><td>$\ln|x| + C$</td></tr>
<tr><td>$e^x$</td><td>$e^x + C$</td><td>$a^x$ ($0 < a \ne 1$)</td><td>$\frac{a^x}{\ln a} + C$</td></tr>
<tr><td>$\cos x$</td><td>$\sin x + C$</td><td>$\sin x$</td><td>$-\cos x + C$</td></tr>
<tr><td>$\frac{1}{\cos^2 x}$</td><td>$\tan x + C$</td><td>$\frac{1}{\sin^2 x}$</td><td>$-\cot x + C$</td></tr></table>
<ul>
<li>$\int_a^b f(x)\,dx = F(b) - F(a)$ với $F$ là một nguyên hàm của $f$ trên $[a; b]$.</li>
<li>Diện tích hình phẳng giữa hai đồ thị: $S = \int_a^b |f(x) - g(x)|\,dx$.</li>
<li>Thể tích vật thể có thiết diện diện tích $S(x)$: $V = \int_a^b S(x)\,dx$. Khối tròn xoay quanh trục $Ox$: $V = \pi \int_a^b f^2(x)\,dx$.</li>
<li>Vật chuyển động với vận tốc $v(t)$: quãng đường từ $t_1$ đến $t_2$ là $\int_{t_1}^{t_2} |v(t)|\,dt$.</li>
</ul>`],
      ["3. Vectơ và tọa độ trong không gian", r`
<p>Cho $\vec{a} = (a_1; a_2; a_3)$ và $\vec{b} = (b_1; b_2; b_3)$.</p>
<ul>
<li>$\vec{a} \cdot \vec{b} = a_1 b_1 + a_2 b_2 + a_3 b_3$; &nbsp; $|\vec{a}| = \sqrt{a_1^2 + a_2^2 + a_3^2}$; &nbsp; $\cos(\vec{a}, \vec{b}) = \frac{\vec{a} \cdot \vec{b}}{|\vec{a}|\,|\vec{b}|}$.</li>
<li>Tích có hướng: $[\vec{a}, \vec{b}] = (a_2 b_3 - a_3 b_2;\ a_3 b_1 - a_1 b_3;\ a_1 b_2 - a_2 b_1)$, vuông góc với cả $\vec{a}$ và $\vec{b}$.</li>
</ul>
<table><tr><th>Đối tượng</th><th>Phương trình, công thức</th></tr>
<tr><td>Mặt phẳng qua $M(x_0; y_0; z_0)$, pháp tuyến $(A; B; C)$</td><td>$A(x - x_0) + B(y - y_0) + C(z - z_0) = 0$</td></tr>
<tr><td>Khoảng cách từ $M$ đến $Ax + By + Cz + D = 0$</td><td>$d = \frac{|Ax_0 + By_0 + Cz_0 + D|}{\sqrt{A^2 + B^2 + C^2}}$</td></tr>
<tr><td>Đường thẳng qua $M$, chỉ phương $(a; b; c)$</td><td>$x = x_0 + at,\ y = y_0 + bt,\ z = z_0 + ct$</td></tr>
<tr><td>Mặt cầu tâm $I(a; b; c)$, bán kính $R$</td><td>$(x-a)^2 + (y-b)^2 + (z-c)^2 = R^2$</td></tr>
<tr><td>Dạng khai triển $x^2 + y^2 + z^2 - 2ax - 2by - 2cz + d = 0$</td><td>$R = \sqrt{a^2 + b^2 + c^2 - d}$ (cần $a^2 + b^2 + c^2 > d$)</td></tr></table>
<p><b>Góc:</b> giữa hai đường thẳng hoặc hai mặt phẳng dùng $\cos$ với giá trị tuyệt đối của tích vô hướng; giữa đường thẳng và mặt phẳng dùng $\sin$.</p>`],
      ["4. Thống kê với mẫu số liệu ghép nhóm", r`
<p>Mẫu có $n$ số liệu, nhóm thứ $i$ là $[u_i; u_{i+1})$ với tần số $m_i$ và giá trị đại diện $x_i$.</p>
<ul>
<li>Số trung bình: $\bar{x} = \frac{m_1 x_1 + \dots + m_k x_k}{n}$.</li>
<li>Phương sai: $s^2 = \frac{1}{n}\left[m_1 (x_1 - \bar{x})^2 + \dots + m_k (x_k - \bar{x})^2\right]$; độ lệch chuẩn $s = \sqrt{s^2}$.</li>
<li>Tứ phân vị thứ $r$ nằm ở nhóm $p$: $Q_r = u_p + \frac{\frac{rn}{4} - (m_1 + \dots + m_{p-1})}{m_p}\,(u_{p+1} - u_p)$. Khoảng tứ phân vị: $\Delta_Q = Q_3 - Q_1$.</li>
</ul>`],
      ["5. Xác suất có điều kiện", r`
<ul>
<li>$P(A|B) = \frac{P(AB)}{P(B)}$ với $P(B) > 0$, suy ra $P(AB) = P(B)\,P(A|B)$.</li>
<li>Xác suất toàn phần: $P(A) = P(B)\,P(A|B) + P(\bar{B})\,P(A|\bar{B})$.</li>
<li>Công thức Bayes: $P(B|A) = \frac{P(B)\,P(A|B)}{P(A)}$ với $P(A) > 0$.</li>
<li>$A$, $B$ độc lập khi và chỉ khi $P(AB) = P(A)\,P(B)$.</li>
</ul>`],
      ["6. Kiến thức lớp 11 hay gặp lại", r`
<ul>
<li>Lôgarit ($0 < a \ne 1$; $x, y > 0$): $\log_a (xy) = \log_a x + \log_a y$; &nbsp; $\log_a \frac{x}{y} = \log_a x - \log_a y$; &nbsp; $\log_a x^{\alpha} = \alpha \log_a x$.</li>
<li>Cấp số cộng: $u_n = u_1 + (n-1)d$; &nbsp; $S_n = \frac{n(u_1 + u_n)}{2}$.</li>
<li>Cấp số nhân: $u_n = u_1 q^{n-1}$; &nbsp; $S_n = u_1 \frac{1 - q^n}{1 - q}$ ($q \ne 1$).</li>
<li>Đạo hàm: $(uv)' = u'v + uv'$; &nbsp; $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^2}$; &nbsp; $(e^u)' = u' e^u$; &nbsp; $(\ln u)' = \frac{u'}{u}$.</li>
<li>Thể tích: khối chóp $V = \frac{1}{3}Bh$; khối lăng trụ $V = Bh$.</li>
</ul>`],
    ],
  },
  {
    slug: "toan-bai-tap-tu-luyen",
    subject: "Toán",
    title: "Bài tập tự luyện Toán 12 (có đáp án)",
    intro: "Đề ngắn theo ba dạng câu hỏi của kỳ thi tốt nghiệp THPT. Hãy tự làm trong khoảng 45 phút rồi mới xem lời giải ở cuối.",
    parts: [
      {
        title: "Phần I. Trắc nghiệm nhiều lựa chọn", hint: "Mỗi câu chọn một phương án đúng.",
        items: [
          { q: r`Hàm số $y = x^3 - 3x^2 + 1$ nghịch biến trên khoảng nào?`, o: [r`$(-\infty; 0)$`, r`$(0; 2)$`, r`$(2; +\infty)$`, r`$(-1; 1)$`], a: 1, s: r`$y' = 3x(x - 2) < 0$ khi $0 < x < 2$.` },
          { q: r`Tiệm cận xiên của đồ thị hàm số $y = \frac{x^2 + 2x + 3}{x + 1}$ là`, o: [r`$y = x + 1$`, r`$y = x + 2$`, r`$y = x - 1$`, r`$y = x + 3$`], a: 0, s: r`$y = x + 1 + \frac{2}{x+1}$ và $\frac{2}{x+1} \to 0$ khi $x \to \pm\infty$.` },
          { q: r`Giá trị lớn nhất của $f(x) = x^3 - 3x + 2$ trên đoạn $[0; 2]$ bằng`, o: ["$0$", "$2$", "$4$", "$6$"], a: 2, s: r`$f(0) = 2$, $f(1) = 0$, $f(2) = 4$.`, check: () => Math.max(...Array.from({ length: 2001 }, (_, i) => (i / 1000) ** 3 - 3 * (i / 1000) + 2)) },
          { q: r`Tích phân $\int_1^2 (3x^2 - 2x)\,dx$ bằng`, o: ["$3$", "$4$", "$5$", "$7$"], a: 1, s: r`$\left. (x^3 - x^2) \right|_1^2 = 4 - 0 = 4$.`, check: () => { let s = 0; const N = 1e5; for (let i = 0; i < N; i++) { const x = 1 + (i + 0.5) / N; s += (3 * x * x - 2 * x) / N; } return s; } },
          { q: r`Cho $\vec{a} = (1; 2; -2)$ và $\vec{b} = (2; -1; 2)$. Tích vô hướng $\vec{a} \cdot \vec{b}$ bằng`, o: ["$-4$", "$4$", "$0$", "$8$"], a: 0, s: r`$1 \cdot 2 + 2 \cdot (-1) + (-2) \cdot 2 = -4$.`, check: () => 1 * 2 + 2 * -1 + -2 * 2 },
          { q: r`Khoảng cách từ $M(1; 2; 3)$ đến mặt phẳng $2x - y + 2z - 3 = 0$ bằng`, o: ["$1$", "$2$", "$3$", "$5$"], a: 0, s: r`$d = \frac{|2 - 2 + 6 - 3|}{\sqrt{4 + 1 + 4}} = \frac{3}{3} = 1$.`, check: () => Math.abs(2 - 2 + 6 - 3) / Math.hypot(2, -1, 2) },
          { q: r`Cho $P(A) = 0,4$ và $P(B|A) = 0,5$. Khi đó $P(AB)$ bằng`, o: ["0,2", "0,9", "0,8", "0,1"], a: 0, s: r`$P(AB) = P(A)\,P(B|A) = 0,4 \cdot 0,5 = 0,2$.`, check: () => 0.4 * 0.5 },
          { q: r`Nghiệm của phương trình $\log_2 (x - 1) = 3$ là`, o: ["$x = 7$", "$x = 8$", "$x = 9$", "$x = 10$"], a: 2, s: r`$x - 1 = 2^3 = 8$ nên $x = 9$ (thỏa điều kiện $x > 1$).`, check: () => 2 ** 3 + 1 },
        ],
      },
      {
        title: "Phần II. Trắc nghiệm đúng sai", hint: "Trong mỗi ý a), b), c), d), chọn Đúng hoặc Sai.",
        items: [
          { q: r`Cho hàm số $y = \frac{x^2 - 3x + 6}{x - 2}$.`, tf: [
            [r`Tập xác định của hàm số là $\mathbb{R} \setminus \{2\}$.`, true, r`Mẫu khác 0 khi $x \ne 2$.`],
            [r`Hàm số nghịch biến trên khoảng $(0; 4)$.`, false, r`Hàm số không xác định tại $x = 2$; nó chỉ nghịch biến trên từng khoảng $(0; 2)$ và $(2; 4)$.`],
            [r`Đồ thị có tiệm cận xiên $y = x - 1$.`, true, r`$y = x - 1 + \frac{4}{x - 2}$.`, () => [3, 7, -5].every((x) => Math.abs((x * x - 3 * x + 6) / (x - 2) - (x - 1 + 4 / (x - 2))) < 1e-9)],
            [r`Giá trị cực đại lớn hơn giá trị cực tiểu.`, false, r`$y' = 1 - \frac{4}{(x-2)^2} = 0$ khi $x = 0$ hoặc $x = 4$. Giá trị cực đại $y(0) = -3$, giá trị cực tiểu $y(4) = 5$.`, () => { const f = (x) => (x * x - 3 * x + 6) / (x - 2); if (f(0) !== -3 || f(4) !== 5) throw new Error("cực trị"); return f(0) > f(4); }],
          ] },
          { q: r`Một nhà máy có hai dây chuyền. Dây chuyền I làm ra 60% số sản phẩm với tỉ lệ lỗi 2%; dây chuyền II làm ra 40% số sản phẩm với tỉ lệ lỗi 5%. Lấy ngẫu nhiên một sản phẩm.`, tf: [
            [r`Nếu sản phẩm do dây chuyền II làm ra thì xác suất nó bị lỗi là 0,05.`, true, r`Đây chính là tỉ lệ lỗi của dây chuyền II.`],
            [r`Xác suất lấy được sản phẩm lỗi là 0,032.`, true, r`$0,6 \cdot 0,02 + 0,4 \cdot 0,05 = 0,032$.`, () => Math.abs(0.6 * 0.02 + 0.4 * 0.05 - 0.032) < 1e-12],
            [r`Biết sản phẩm bị lỗi, xác suất nó do dây chuyền I làm ra là 0,375.`, true, r`$\frac{0,6 \cdot 0,02}{0,032} = 0,375$.`, () => Math.abs((0.6 * 0.02) / 0.032 - 0.375) < 1e-12],
            [r`Biết sản phẩm không lỗi, xác suất nó do dây chuyền II làm ra lớn hơn 0,4.`, false, r`$\frac{0,4 \cdot 0,95}{1 - 0,032} = \frac{0,38}{0,968} \approx 0,393 < 0,4$.`, () => (0.4 * 0.95) / (1 - 0.032) > 0.4],
          ] },
        ],
      },
      {
        title: "Phần III. Trắc nghiệm trả lời ngắn", hint: "Ghi kết quả bằng số, tối đa 4 ký tự.",
        items: [
          { q: r`Tính diện tích hình phẳng giới hạn bởi hai đồ thị $y = x^2$ và $y = 2x$ (làm tròn đến hàng phần trăm).`, sa: "1,33", s: r`Hai đồ thị cắt nhau tại $x = 0$ và $x = 2$. $S = \int_0^2 (2x - x^2)\,dx = 4 - \frac{8}{3} = \frac{4}{3} \approx 1,33$.`, check: () => 4 - 8 / 3 },
          { q: r`Từ tấm nhôm hình vuông cạnh 12 cm, người ta cắt ở bốn góc bốn hình vuông cạnh $x$ cm rồi gập thành hộp không nắp. Thể tích lớn nhất của hộp là bao nhiêu cm³?`, sa: "128", s: r`$V = x(12 - 2x)^2$ với $0 < x < 6$; $V' = (12 - 2x)(12 - 6x) = 0$ khi $x = 2$. $V(2) = 2 \cdot 8^2 = 128$.`, check: () => Math.max(...Array.from({ length: 6001 }, (_, i) => (i / 1000) * (12 - 2 * (i / 1000)) ** 2)) },
          { q: r`Mặt phẳng $2x + 2y + z - 4 = 0$ cắt mặt cầu $x^2 + y^2 + z^2 - 2x + 4y - 4 = 0$ theo một đường tròn. Tính bán kính đường tròn đó (làm tròn đến hàng phần trăm).`, sa: "2,24", s: r`Tâm $I(1; -2; 0)$, $R = \sqrt{1 + 4 + 0 + 4} = 3$. $d = \frac{|2 - 4 + 0 - 4|}{3} = 2$. Vậy $r = \sqrt{9 - 4} = \sqrt{5} \approx 2,24$.`, check: () => Math.sqrt(1 + 4 + 4 - (Math.abs(2 - 4 - 4) / 3) ** 2) },
          { q: r`Thời gian tự học mỗi ngày của 50 học sinh (phút): nhóm $[0; 10)$ có 5 em, $[10; 20)$ có 15 em, $[20; 30)$ có 20 em, $[30; 40)$ có 10 em. Tính độ lệch chuẩn của mẫu số liệu ghép nhóm.`, sa: "9", s: r`$\bar{x} = \frac{5 \cdot 5 + 15 \cdot 15 + 20 \cdot 25 + 10 \cdot 35}{50} = 22$. $s^2 = \frac{5 \cdot 17^2 + 15 \cdot 7^2 + 20 \cdot 3^2 + 10 \cdot 13^2}{50} = 81$ nên $s = 9$.`, check: () => { const g = [[5, 5], [15, 15], [25, 20], [35, 10]]; const n = 50, m = g.reduce((s, [x, k]) => s + x * k, 0) / n; return round(Math.sqrt(g.reduce((s, [x, k]) => s + k * (x - m) ** 2, 0) / n), 9); } },
        ],
      },
    ],
  },
];
