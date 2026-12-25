const r = String.raw;

export default [
  {
    slug: "sinh-hoc-kien-thuc-trong-tam",
    subject: "Sinh học",
    title: "Kiến thức trọng tâm Sinh học 12",
    intro: "Tóm tắt di truyền học, tiến hóa và sinh thái học của Sinh học 12 chương trình 2018, kèm công thức tính.",
    sections: [
      ["1. Di truyền phân tử", r`
<p>Gọi $N$ là tổng số nucleotide của gene mạch kép.</p>
<table><tr><th>Đại lượng</th><th>Công thức</th></tr>
<tr><td>Nguyên tắc bổ sung</td><td>$A = T$, $G = C$; &nbsp; $N = 2A + 2G$; &nbsp; $\%A + \%G = 50\%$</td></tr>
<tr><td>Chiều dài gene</td><td>$L = \frac{N}{2} \cdot 3,4$ (Å), 1 Å = 0,1 nm</td></tr>
<tr><td>Số liên kết hydrogen</td><td>$H = 2A + 3G$</td></tr>
<tr><td>Số phân tử DNA sau $k$ lần tái bản</td><td>$2^k$; số phân tử có cả hai mạch mới là $2^k - 2$</td></tr>
<tr><td>Số nucleotide môi trường cung cấp</td><td>$N(2^k - 1)$</td></tr></table>
<ul>
<li>Codon mở đầu trên mRNA: 5'AUG3'. Codon kết thúc: 5'UAA3', 5'UAG3', 5'UGA3'.</li>
<li>Operon lac ở <i>E. coli</i> gồm vùng promoter P, vùng operator O và nhóm gene cấu trúc Z, Y, A. Gene điều hòa lacI nằm ngoài operon và luôn được biểu hiện. Khi có lactose, protein ức chế mất khả năng bám vào O nên nhóm gene cấu trúc được phiên mã.</li>
</ul>`],
      ["2. Đột biến nhiễm sắc thể", r`
<table><tr><th>Dạng</th><th>Bộ nhiễm sắc thể</th></tr>
<tr><td>Thể một, thể ba (lệch bội)</td><td>$2n - 1$, $2n + 1$</td></tr>
<tr><td>Tự đa bội</td><td>$3n$, $4n$, ... cùng một loài</td></tr>
<tr><td>Dị đa bội (song nhị bội)</td><td>$2n_A + 2n_B$ của hai loài khác nhau</td></tr></table>
<p>Đột biến cấu trúc gồm mất đoạn, lặp đoạn, đảo đoạn và chuyển đoạn.</p>`],
      ["3. Quy luật di truyền", r`
<ul>
<li>Cơ thể dị hợp $n$ cặp gene phân li độc lập, trội hoàn toàn, tự thụ phấn: $2^n$ loại giao tử, $3^n$ loại kiểu gene và $2^n$ loại kiểu hình ở đời con; tỉ lệ kiểu hình $(3 : 1)^n$.</li>
<li>Hoán vị gene: tần số $f$ bằng tổng tỉ lệ các giao tử hoán vị, $f \le 50\%$. Cơ thể $\frac{AB}{ab}$ cho $AB = ab = \frac{1 - f}{2}$ và $Ab = aB = \frac{f}{2}$.</li>
<li>Gene ở vùng không tương đồng trên X: con trai nhận allele từ mẹ; tính trạng lặn thường gặp ở nam nhiều hơn.</li>
<li>Gene ngoài nhân (ti thể, lục lạp): di truyền theo dòng mẹ, đời con có kiểu hình giống mẹ.</li>
</ul>`],
      ["4. Di truyền quần thể", r`
<ul>
<li>Quần thể có tỉ lệ kiểu gene $x\,AA : y\,Aa : z\,aa$: tần số allele $p_A = x + \frac{y}{2}$, $q_a = z + \frac{y}{2}$.</li>
<li>Cân bằng Hardy – Weinberg: $p^2\,AA + 2pq\,Aa + q^2\,aa = 1$.</li>
<li>Tự thụ phấn qua $n$ thế hệ: $Aa = \frac{y}{2^n}$; phần dị hợp giảm đi chia đều cho $AA$ và $aa$. Tần số allele không đổi.</li>
</ul>`],
      ["5. Tiến hóa", r`
<table><tr><th>Nhân tố</th><th>Tác động lên tần số allele</th><th>Có hướng</th></tr>
<tr><td>Đột biến</td><td>Thay đổi rất chậm, tạo nguồn biến dị sơ cấp</td><td>Không</td></tr>
<tr><td>Dòng gene (di nhập gene)</td><td>Thay đổi, có thể mang đến allele mới</td><td>Không</td></tr>
<tr><td>Phiêu bạt di truyền</td><td>Thay đổi đột ngột, mạnh ở quần thể nhỏ</td><td>Không</td></tr>
<tr><td>Chọn lọc tự nhiên</td><td>Tác động trực tiếp lên kiểu hình, qua đó làm thay đổi tần số allele</td><td>Có</td></tr>
<tr><td>Giao phối không ngẫu nhiên</td><td>Không đổi tần số allele, chỉ đổi thành phần kiểu gene</td><td>Không</td></tr></table>`],
      ["6. Sinh thái học", r`
<ul>
<li>Quan hệ hỗ trợ khác loài: cộng sinh (hai bên cùng lợi, gắn bó bắt buộc), hợp tác (cùng lợi, không bắt buộc), hội sinh (một bên lợi, bên kia không lợi không hại).</li>
<li>Quan hệ đối kháng: cạnh tranh, kí sinh, ức chế – cảm nhiễm, sinh vật này ăn sinh vật khác.</li>
<li>Tăng trưởng theo tiềm năng sinh học có đường cong hình chữ J; tăng trưởng trong môi trường có giới hạn có đường cong hình chữ S.</li>
<li>Hiệu suất sinh thái giữa hai bậc dinh dưỡng liền kề: $H = \frac{C_{i+1}}{C_i} \cdot 100\%$. Năng lượng truyền một chiều và giảm dần qua các bậc.</li>
<li>Trong chuỗi mở đầu bằng thực vật, sinh vật tiêu thụ bậc $k$ thuộc bậc dinh dưỡng cấp $k + 1$.</li>
</ul>`],
    ],
  },
  {
    slug: "sinh-hoc-bai-tap-tu-luyen",
    subject: "Sinh học",
    title: "Bài tập tự luyện Sinh học 12 (có đáp án)",
    intro: "Đề ngắn theo ba dạng câu hỏi của kỳ thi tốt nghiệp THPT. Hãy tự làm trước rồi mới xem lời giải ở cuối.",
    parts: [
      {
        title: "Phần I. Trắc nghiệm nhiều lựa chọn", hint: "Mỗi câu chọn một phương án đúng.",
        items: [
          { q: r`Codon nào sau đây trên mRNA là codon mở đầu?`, o: ["5'UAA3'", "5'AUG3'", "5'UAG3'", "5'UGA3'"], a: 1, s: r`Ba codon còn lại là codon kết thúc.` },
          { q: r`Một gene có 3000 nucleotide, trong đó loại A chiếm 20%. Số nucleotide loại G của gene là`, o: ["600", "900", "1200", "1500"], a: 1, s: r`$\%G = 50\% - 20\% = 30\%$; $G = 0,3 \cdot 3000 = 900$.`, check: () => (0.5 - 0.2) * 3000 },
          { q: r`Loài có $2n = 24$. Tế bào sinh dưỡng của thể ba thuộc loài này có bao nhiêu nhiễm sắc thể?`, o: ["23", "25", "36", "48"], a: 1, s: r`Thể ba có $2n + 1 = 25$.`, check: () => 24 + 1 },
          { q: r`Allele A trội hoàn toàn so với a. Phép lai $Aa \times Aa$ cho đời con có tỉ lệ kiểu hình`, o: ["1 : 1", "1 : 2 : 1", "3 : 1", "100% trội"], a: 2, s: r`Kiểu gene $1\,AA : 2\,Aa : 1\,aa$ nên kiểu hình 3 trội : 1 lặn.` },
          { q: r`Quần thể cân bằng di truyền có tần số allele $a = 0,3$. Tỉ lệ kiểu gene $aa$ là`, o: ["0,09", "0,3", "0,42", "0,49"], a: 0, s: r`$q^2 = 0,3^2 = 0,09$.`, check: () => 0.3 ** 2 },
          { q: r`Nhân tố tiến hóa nào sau đây có hướng?`, o: ["Đột biến", "Phiêu bạt di truyền", "Chọn lọc tự nhiên", "Dòng gene"], a: 2, s: r`Chọn lọc tự nhiên làm thay đổi tần số allele theo hướng thích nghi với môi trường.` },
          { q: r`Quan hệ giữa vi khuẩn nốt sần và cây họ Đậu là`, o: ["hội sinh", "cộng sinh", "kí sinh", "cạnh tranh"], a: 1, s: r`Vi khuẩn cung cấp nitrogen cho cây, cây cung cấp chất hữu cơ; hai bên gắn bó chặt chẽ và cùng có lợi.` },
          { q: r`Trong chuỗi thức ăn Cỏ → Châu chấu → Ếch → Rắn, ếch là sinh vật`, o: ["sản xuất", "tiêu thụ bậc 1", "tiêu thụ bậc 2", "tiêu thụ bậc 3"], a: 2, s: r`Châu chấu là sinh vật tiêu thụ bậc 1, ếch ăn châu chấu nên là bậc 2.` },
        ],
      },
      {
        title: "Phần II. Trắc nghiệm đúng sai", hint: "Trong mỗi ý a), b), c), d), chọn Đúng hoặc Sai.",
        items: [
          { q: r`Xét cơ chế điều hòa operon lac ở <i>E. coli</i>.`, tf: [
            [r`Khi môi trường không có lactose, protein ức chế liên kết với vùng operator.`, true, r`Vì vậy nhóm gene cấu trúc không được phiên mã.`],
            [r`Khi môi trường có lactose, nhóm gene cấu trúc được phiên mã.`, true, r`Chất cảm ứng làm protein ức chế biến đổi cấu hình, không bám được vào operator.`],
            [r`Gene điều hòa lacI là một thành phần của operon lac.`, false, r`Gene này nằm ngoài operon.`],
            [r`Gene điều hòa lacI chỉ được biểu hiện khi môi trường có lactose.`, false, r`Gene điều hòa được biểu hiện cả khi có và không có lactose.`],
          ] },
          { q: r`Hai cặp gene A, a và B, b phân li độc lập, trội hoàn toàn. Cho phép lai $AaBb \times AaBb$.`, tf: [
            [r`Đời con có 9 loại kiểu gene.`, true, r`$3 \cdot 3 = 9$.`, () => 3 * 3 === 9],
            [r`Tỉ lệ cây trội về cả hai tính trạng là $\frac{9}{16}$.`, true, r`$\frac{3}{4} \cdot \frac{3}{4} = \frac{9}{16}$.`, () => 0.75 * 0.75 === 9 / 16],
            [r`Tỉ lệ cây thuần chủng ở đời con là $\frac{1}{4}$.`, true, r`Mỗi cặp gene cho $\frac{1}{2}$ đồng hợp; $\frac{1}{2} \cdot \frac{1}{2} = \frac{1}{4}$.`, () => 0.5 * 0.5 === 0.25],
            [r`Trong số cây trội về cả hai tính trạng, tỉ lệ cây thuần chủng là $\frac{1}{16}$.`, false, r`$\frac{1/16}{9/16} = \frac{1}{9}$.`, () => Math.abs((1 / 16) / (9 / 16) - 1 / 16) < 1e-9],
          ] },
        ],
      },
      {
        title: "Phần III. Trắc nghiệm trả lời ngắn", hint: "Ghi kết quả bằng số, tối đa 4 ký tự.",
        items: [
          { q: r`Một gene mạch kép dài 4080 Å. Gene này có tổng số bao nhiêu nucleotide?`, sa: "2400", s: r`$N = \frac{2L}{3,4} = \frac{2 \cdot 4080}{3,4} = 2400$.`, check: () => (2 * 4080) / 3.4 },
          { q: r`Một phân tử DNA tái bản liên tiếp 4 lần. Có bao nhiêu phân tử DNA con mang cả hai mạch được tổng hợp hoàn toàn từ nguyên liệu mới?`, sa: "14", s: r`$2^4 - 2 = 14$ (hai mạch cũ nằm ở hai phân tử khác nhau).`, check: () => 2 ** 4 - 2 },
          { q: r`Quần thể ban đầu gồm 100% cây có kiểu gene Aa. Sau 3 thế hệ tự thụ phấn liên tiếp, tỉ lệ cây Aa là bao nhiêu phần trăm?`, sa: "12,5", s: r`$\left(\frac{1}{2}\right)^3 = 0,125 = 12,5\%$.`, check: () => 100 / 2 ** 3 },
          { q: r`Trong một hệ sinh thái, sinh vật sản xuất tích lũy $1,5 \cdot 10^6$ kcal, sinh vật tiêu thụ bậc 1 tích lũy $1,8 \cdot 10^5$ kcal. Hiệu suất sinh thái giữa hai bậc này là bao nhiêu phần trăm?`, sa: "12", s: r`$H = \frac{1,8 \cdot 10^5}{1,5 \cdot 10^6} \cdot 100\% = 12\%$.`, check: () => (1.8e5 / 1.5e6) * 100 },
        ],
      },
    ],
  },
];
