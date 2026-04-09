import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ForbiddenException,
} from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class CompanyInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user.companyId) {
      throw new ForbiddenException('Usuario no asociado a ninguna empresa');
    }

    // Inject companyId into request for downstream use
    request.companyId = user.companyId;
    return next.handle();
  }
}
