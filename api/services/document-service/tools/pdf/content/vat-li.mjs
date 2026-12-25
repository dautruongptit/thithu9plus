const r = String.raw;

export default [
  {
    slug: "vat-li-cong-thuc-trong-tam",
    subject: "Vật lí",
    title: "Công thức trọng tâm Vật lí 12",
    intro: "Bốn chủ đề của Vật lí 12 chương trình 2018: vật lí nhiệt, khí lí tưởng, từ trường, vật lí hạt nhân.",
    sections: [
      ["1. Vật lí nhiệt", r`
<table><tr><th>Đại lượng</th><th>Công thức</th><th>Ghi chú</th></tr>
<tr><td>Nhiệt độ tuyệt đối</td><td>$T(\mathrm{K}) = t(^\circ\mathrm{C}) + 273$</td><td>Độ chênh lệch 1 K bằng 1 °C</td></tr>
<tr><td>Nhiệt lượng khi đổi nhiệt độ</td><td>$Q = mc\,\Delta T$</td><td>$c$: nhiệt dung riêng, J/(kg·K)</td></tr>
<tr><td>Nhiệt lượng nóng chảy</td><td>$Q = \lambda m$</td><td>$\lambda$: nhiệt nóng chảy riêng, J/kg</td></tr>
<tr><td>Nhiệt lượng hóa hơi</td><td>$Q = Lm$</td><td>$L$: nhiệt hóa hơi riêng, J/kg</td></tr>
<tr><td>Định luật I nhiệt động lực học</td><td>$\Delta U = A + Q$</td><td>$A > 0$: hệ nhận công; $Q > 0$: hệ nhận nhiệt</td></tr></table>
<p><b>Dễ sai:</b> trong lúc chất rắn kết tinh nóng chảy hoặc chất lỏng sôi, nhiệt độ không đổi dù vẫn nhận nhiệt. Nếu đề cho "khí thực hiện công" thì $A$ mang dấu âm.</p>`],
      ["2. Khí lí tưởng", r`
<ul>
<li>Đẳng nhiệt ($T$ không đổi): $p_1 V_1 = p_2 V_2$.</li>
<li>Đẳng áp ($p$ không đổi): $\frac{V_1}{T_1} = \frac{V_2}{T_2}$.</li>
<li>Phương trình trạng thái: $\frac{p_1 V_1}{T_1} = \frac{p_2 V_2}{T_2}$; &nbsp; $pV = nRT$ với $R \approx 8,31$ J/(mol·K), $n = \frac{m}{M} = \frac{N}{N_A}$.</li>
<li>Áp suất theo động học phân tử: $p = \frac{1}{3} \mu m \overline{v^2}$, trong đó $\mu$ là số phân tử trong một đơn vị thể tích, $m$ là khối lượng một phân tử.</li>
<li>Động năng tịnh tiến trung bình của phân tử: $\overline{W_đ} = \frac{3}{2} kT$ với $k = \frac{R}{N_A} \approx 1,38 \cdot 10^{-23}$ J/K.</li>
<li>Công khối khí thực hiện khi giãn nở đẳng áp: $A' = p(V_2 - V_1)$.</li>
</ul>
<p><b>Dễ sai:</b> phải đổi nhiệt độ sang kelvin trước khi thay số.</p>`],
      ["3. Từ trường và cảm ứng điện từ", r`
<table><tr><th>Đại lượng</th><th>Công thức</th></tr>
<tr><td>Lực từ lên đoạn dây dẫn ($\alpha$ là góc giữa dây và $\vec{B}$)</td><td>$F = BIL \sin\alpha$</td></tr>
<tr><td>Từ thông qua khung $N$ vòng ($\alpha$ là góc giữa pháp tuyến và $\vec{B}$)</td><td>$\Phi = NBS \cos\alpha$</td></tr>
<tr><td>Độ lớn suất điện động cảm ứng</td><td>$|e| = \left|\frac{\Delta\Phi}{\Delta t}\right|$</td></tr>
<tr><td>Suất điện động cực đại của khung dây quay đều</td><td>$E_0 = NBS\omega$</td></tr>
<tr><td>Giá trị hiệu dụng của dòng điện xoay chiều hình sin</td><td>$I = \frac{I_0}{\sqrt{2}}$, &nbsp; $U = \frac{U_0}{\sqrt{2}}$</td></tr>
<tr><td>Máy biến áp lí tưởng</td><td>$\frac{U_1}{U_2} = \frac{N_1}{N_2}$, &nbsp; $U_1 I_1 = U_2 I_2$</td></tr>
<tr><td>Bước sóng của sóng điện từ trong chân không</td><td>$\lambda = \frac{c}{f}$ với $c \approx 3 \cdot 10^8$ m/s</td></tr></table>
<p><b>Định luật Lenz:</b> dòng điện cảm ứng có chiều sao cho từ trường nó sinh ra chống lại sự biến thiên của từ thông ban đầu.</p>`],
      ["4. Vật lí hạt nhân", r`
<ul>
<li>Hạt nhân $^{A}_{Z}X$ có $Z$ proton và $N = A - Z$ neutron.</li>
<li>Độ hụt khối: $\Delta m = Z m_p + (A - Z) m_n - m_X$. Năng lượng liên kết: $E_{lk} = \Delta m\,c^2$ với $1\,\mathrm{u}\,c^2 \approx 931,5$ MeV.</li>
<li>Năng lượng liên kết riêng: $\frac{E_{lk}}{A}$. Giá trị này càng lớn, hạt nhân càng bền vững.</li>
<li>Phóng xạ: $N_t = N_0 \cdot 2^{-t/T} = N_0 e^{-\lambda t}$, hằng số phóng xạ $\lambda = \frac{\ln 2}{T}$, độ phóng xạ $H = \lambda N$.</li>
<li>Phản ứng hạt nhân bảo toàn số nucleon, điện tích, động lượng và năng lượng toàn phần; không bảo toàn số proton, số neutron và khối lượng nghỉ.</li>
</ul>
<table><tr><th>Phóng xạ</th><th>Hạt phát ra</th><th>Hạt nhân con so với hạt nhân mẹ</th></tr>
<tr><td>$\alpha$</td><td>$^{4}_{2}\mathrm{He}$</td><td>$A$ giảm 4, $Z$ giảm 2</td></tr>
<tr><td>$\beta^-$</td><td>$^{0}_{-1}e$</td><td>$A$ không đổi, $Z$ tăng 1</td></tr>
<tr><td>$\beta^+$</td><td>$^{0}_{1}e$</td><td>$A$ không đổi, $Z$ giảm 1</td></tr>
<tr><td>$\gamma$</td><td>Photon năng lượng cao</td><td>$A$ và $Z$ không đổi</td></tr></table>`],
    ],
  },
  {
    slug: "vat-li-bai-tap-tu-luyen",
    subject: "Vật lí",
    title: "Bài tập tự luyện Vật lí 12 (có đáp án)",
    intro: "Đề ngắn theo ba dạng câu hỏi của kỳ thi tốt nghiệp THPT. Lấy $T(\\mathrm{K}) = t(^\\circ\\mathrm{C}) + 273$, $R = 8,31$ J/(mol·K), $1\\,\\mathrm{u}\\,c^2 = 931,5$ MeV.",
    parts: [
      {
        title: "Phần I. Trắc nghiệm nhiều lựa chọn", hint: "Mỗi câu chọn một phương án đúng.",
        items: [
          { q: r`Nhiệt độ 27 °C ứng với bao nhiêu kelvin?`, o: ["246 K", "273 K", "300 K", "327 K"], a: 2, s: r`$T = 27 + 273 = 300$ K.`, check: () => 27 + 273 },
          { q: r`Cần nhiệt lượng bao nhiêu để đun 2 kg nước từ 20 °C lên 70 °C? Biết $c = 4200$ J/(kg·K).`, o: ["42 kJ", "420 kJ", "588 kJ", "840 kJ"], a: 1, s: r`$Q = mc\,\Delta T = 2 \cdot 4200 \cdot 50 = 420000$ J $= 420$ kJ.`, check: () => (2 * 4200 * (70 - 20)) / 1000 },
          { q: r`Một khối khí nhận nhiệt lượng 300 J và thực hiện công 120 J. Độ biến thiên nội năng của khối khí là`, o: ["180 J", "420 J", "−180 J", "−420 J"], a: 0, s: r`Khí thực hiện công nên $A = -120$ J. $\Delta U = A + Q = -120 + 300 = 180$ J.`, check: () => 300 - 120 },
          { q: r`Nén đẳng nhiệt một lượng khí lí tưởng từ 6 lít, áp suất 1 atm xuống còn 2 lít. Áp suất lúc sau là`, o: ["2 atm", "3 atm", "4 atm", "12 atm"], a: 1, s: r`$p_2 = \frac{p_1 V_1}{V_2} = \frac{1 \cdot 6}{2} = 3$ atm.`, check: () => (1 * 6) / 2 },
          { q: r`Khi nhiệt độ tuyệt đối của khí lí tưởng tăng 2 lần thì động năng tịnh tiến trung bình của phân tử khí`, o: ["không đổi", r`tăng $\sqrt{2}$ lần`, "tăng 2 lần", "tăng 4 lần"], a: 2, s: r`$\overline{W_đ} = \frac{3}{2} kT$ tỉ lệ thuận với $T$.` },
          { q: r`Đoạn dây dài 0,4 m mang dòng điện 5 A đặt vuông góc với đường sức của từ trường đều $B = 0,02$ T. Lực từ tác dụng lên đoạn dây có độ lớn`, o: ["0,004 N", "0,04 N", "0,1 N", "0,4 N"], a: 1, s: r`$F = BIL = 0,02 \cdot 5 \cdot 0,4 = 0,04$ N.`, check: () => 0.02 * 5 * 0.4 },
          { q: r`Số neutron trong hạt nhân $^{235}_{92}\mathrm{U}$ là`, o: ["92", "143", "235", "327"], a: 1, s: r`$N = A - Z = 235 - 92 = 143$.`, check: () => 235 - 92 },
          { q: r`Sau 3 chu kì bán rã, số hạt nhân phóng xạ còn lại bằng bao nhiêu phần trăm ban đầu?`, o: ["12,5%", "25%", "33,3%", "87,5%"], a: 0, s: r`$\left(\frac{1}{2}\right)^3 = 0,125 = 12,5\%$.`, check: () => 100 / 2 ** 3 },
        ],
      },
      {
        title: "Phần II. Trắc nghiệm đúng sai", hint: "Trong mỗi ý a), b), c), d), chọn Đúng hoặc Sai.",
        items: [
          { q: r`Dùng bộ đun công suất 1000 W để làm nóng chảy hoàn toàn 0,5 kg nước đá ở 0 °C rồi đun tiếp. Bỏ qua hao phí. Biết $\lambda = 3,34 \cdot 10^5$ J/kg, $c_{\text{nước}} = 4200$ J/(kg·K).`, tf: [
            [r`Trong lúc nước đá đang tan, nhiệt độ của hỗn hợp nước và nước đá không đổi.`, true, r`Nước đá là chất rắn kết tinh, nóng chảy ở nhiệt độ xác định.`],
            [r`Nhiệt lượng cần để nước đá tan hết là 167 kJ.`, true, r`$Q = \lambda m = 3,34 \cdot 10^5 \cdot 0,5 = 167000$ J.`, () => Math.abs(3.34e5 * 0.5 - 167000) < 1e-6],
            [r`Thời gian để nước đá tan hết là 167 s.`, true, r`$t = \frac{Q}{P} = \frac{167000}{1000} = 167$ s.`, () => Math.abs((3.34e5 * 0.5) / 1000 - 167) < 1e-9],
            [r`Sau khi tan hết, đun thêm 60 s thì nhiệt độ nước tăng khoảng 14 °C.`, false, r`$\Delta T = \frac{Pt}{mc} = \frac{60000}{0,5 \cdot 4200} \approx 28,6$ °C.`, () => Math.abs(60000 / (0.5 * 4200) - 14) < 1],
          ] },
          { q: r`Một khung dây phẳng gồm 100 vòng, mỗi vòng có diện tích 50 cm², đặt trong từ trường đều có đường sức vuông góc với mặt phẳng khung. Cảm ứng từ tăng đều từ 0 đến 0,4 T trong 0,2 s.`, tf: [
            [r`Khi $B = 0,4$ T, từ thông qua mỗi vòng dây là $2 \cdot 10^{-3}$ Wb.`, true, r`$\Phi_1 = BS = 0,4 \cdot 50 \cdot 10^{-4} = 2 \cdot 10^{-3}$ Wb.`, () => Math.abs(0.4 * 50e-4 - 2e-3) < 1e-12],
            [r`Suất điện động cảm ứng trong khung có độ lớn 1 V.`, true, r`$|e| = N\frac{\Delta\Phi_1}{\Delta t} = 100 \cdot \frac{2 \cdot 10^{-3}}{0,2} = 1$ V.`, () => Math.abs((100 * 0.4 * 50e-4) / 0.2 - 1) < 1e-9],
            [r`Nếu quay khung để mặt phẳng khung song song với đường sức thì từ thông qua khung bằng 0.`, true, r`Khi đó pháp tuyến vuông góc với $\vec{B}$ nên $\cos\alpha = 0$.`],
            [r`Trong lúc $B$ tăng, từ trường của dòng điện cảm ứng bên trong khung cùng chiều với từ trường ngoài.`, false, r`Theo định luật Lenz, nó ngược chiều để chống lại sự tăng của từ thông.`],
          ] },
        ],
      },
      {
        title: "Phần III. Trắc nghiệm trả lời ngắn", hint: "Ghi kết quả bằng số, tối đa 4 ký tự.",
        items: [
          { q: r`Bình kín dung tích 10 lít chứa 0,5 mol khí lí tưởng ở 27 °C. Áp suất khí trong bình là $x \cdot 10^5$ Pa. Tìm $x$ (làm tròn đến hàng phần trăm).`, sa: "1,25", s: r`$p = \frac{nRT}{V} = \frac{0,5 \cdot 8,31 \cdot 300}{0,01} = 124650$ Pa $\approx 1,25 \cdot 10^5$ Pa.`, check: () => (0.5 * 8.31 * 300) / 0.01 / 1e5 },
          { q: r`Điện áp xoay chiều $u = 311\cos(100\pi t)$ (V) có giá trị hiệu dụng bằng bao nhiêu vôn (làm tròn đến hàng đơn vị)?`, sa: "220", s: r`$U = \frac{311}{\sqrt{2}} \approx 220$ V.`, check: () => 311 / Math.SQRT2 },
          { q: r`Tính năng lượng liên kết riêng của hạt nhân $^{4}_{2}\mathrm{He}$ theo MeV/nucleon (làm tròn đến hàng phần mười). Biết $m_p = 1,0073$ u, $m_n = 1,0087$ u, $m_{He} = 4,0015$ u.`, sa: "7,1", s: r`$\Delta m = 2 \cdot 1,0073 + 2 \cdot 1,0087 - 4,0015 = 0,0305$ u. $E_{lk} = 0,0305 \cdot 931,5 \approx 28,4$ MeV. $\frac{E_{lk}}{4} \approx 7,1$ MeV/nucleon.`, check: () => ((2 * 1.0073 + 2 * 1.0087 - 4.0015) * 931.5) / 4 },
          { q: r`Một mẫu chất phóng xạ có chu kì bán rã 8 ngày và độ phóng xạ ban đầu 800 Bq. Sau 24 ngày, độ phóng xạ của mẫu là bao nhiêu Bq?`, sa: "100", s: r`$H = 800 \cdot 2^{-24/8} = \frac{800}{8} = 100$ Bq.`, check: () => 800 * 2 ** (-24 / 8) },
        ],
      },
    ],
  },
];
