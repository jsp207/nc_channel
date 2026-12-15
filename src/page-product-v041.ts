// @ts-nocheck
// product-v041.html (상품 전시 관리 v0.4.1, 12-07 v0.4-B 복사본)
// 12-15 목록 추가 : 파라미터 없음 = 목록(src/display-list-v041.ts), ?view=new = 새 전시 등록, ?id=N = 그 전시 상세(?id=N&mode=edit 수정). 등록 = src/display-create-v041.ts
//  (12-07 ~ 12-14 시연용으로는 목록 없이 항상 등록 화면을 열었다)
import { unify, editByIdOrNew } from "./unify";
unify({ isEdit: editByIdOrNew, edit: () => import("./display-create-v041"), list: () => import("./display-list-v041") });
