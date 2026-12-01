import {Body,Controller,Get,Module,Post,UseGuards} from '@nestjs/common';
import {JwtAuthGuard} from '../common/jwt-auth.guard';
import {CurrentUser,type RequestUser} from '../common/user.decorator';
import {EditorialService} from './editorial.service';
@UseGuards(JwtAuthGuard)
@Controller('editorial')
export class EditorialController{
 constructor(private readonly service:EditorialService){}
 @Get('maps') maps(@CurrentUser() u:RequestUser){return this.service.list(u.tenantId,'map');}
 @Post('maps') saveMap(@Body() value:unknown,@CurrentUser() u:RequestUser){return this.service.save(u.tenantId,'map',value);}
 @Post('maps/delete') deleteMap(@Body() value:unknown,@CurrentUser() u:RequestUser){return this.service.remove(u.tenantId,'map',value);}
 @Get('drafts') drafts(@CurrentUser() u:RequestUser){return this.service.list(u.tenantId,'draft');}
 @Post('drafts') saveDraft(@Body() value:unknown,@CurrentUser() u:RequestUser){return this.service.save(u.tenantId,'draft',value);}
 @Post('drafts/prepare') prepare(@Body() value:unknown,@CurrentUser() u:RequestUser){return this.service.save(u.tenantId,'draft',value,true);}
 @Post('drafts/delete') deleteDraft(@Body() value:unknown,@CurrentUser() u:RequestUser){return this.service.remove(u.tenantId,'draft',value);}
}
@Module({controllers:[EditorialController],providers:[EditorialService]})
export class EditorialModule{}
