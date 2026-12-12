(set-logic QF_NRA)
(set-option :timeout 10000)
(declare-const x Real)
(declare-const y Real)
(define-fun W () Real (* (- 1 x) (+ 1 y)))
(assert (and (>= x 0) (< x 1) (>= y 0)))
; Can the claim hold?
(push)
(assert (= (= W 1) (= y (/ x (- 1 x)))))
(check-sat)
(pop)
; Can its negation hold?
(assert (not (= (= W 1) (= y (/ x (- 1 x))))))
(check-sat)
